#!/usr/bin/env python3
"""
wordascii.py -- Tasos Koutsofavas word-ASCII identity engine

An image becomes a picture drawn with words from his profile (identity.json).
  * letter STRENGTH comes from the image tone (CLAHE + bilateral, as the approved avatar)
  * letter WEIGHT is JetBrains Mono's real weights (weights.json, 'light' = identity default)
  * letter COLOUR comes from the word's category: statement/name/role ink, skill blue, client green
  * colour only in the mid-tones; the darkest letters stay ink so the form holds
  * everything is drawn at the avatar's letter size (28.4 px) and scaled, so weight is identical at any output size
  * regions: separate subjects (left to right) each get their own word stream; --spark puts a mint block between them

Examples
  python3 wordascii.py photo.jpg avatar.png --mask person                       # 2048 avatar, 72 rows
  python3 wordascii.py cutout.png avatar.png --mask alpha
  python3 wordascii.py hands.png cover@2x.png --size 3168x792 --rows 84 --mask hands-mask.png \
          --regions design,development --spark --fit stretch --outline 0.42  # LinkedIn cover
Outputs: the PNG, plus <out>.grid.txt (116x72 base-36 strength, '.' empty) for the web hero.
"""
import argparse, json, os, sys
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

HERE=os.path.dirname(os.path.abspath(__file__))
B36='0123456789abcdefghijklmnopqrstuvwxyz'
# Brand typeface: JetBrains Mono (SIL OFL 1.1, bundled in ./fonts). DejaVu Sans Mono kept only to reproduce the first avatar.
def font_path(family,style):
    if family=='jetbrains':
        p=os.path.join(HERE,'fonts',f'JetBrainsMono-{style}.ttf')
        if os.path.exists(p): return p
        raise SystemExit(f'missing {p}')
    cands={'Regular':['/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf','/Library/Fonts/DejaVuSansMono.ttf'],
           'Bold':['/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf','/Library/Fonts/DejaVuSansMono-Bold.ttf']}[style]
    for p in cands:
        if os.path.exists(p): return p
    raise SystemExit('DejaVu Sans Mono not found')
def hx(c): return np.array([int(c[i:i+2],16) for i in (1,3,5)],np.float32)

# ---------- masks ----------
def mask_person(img):
    from rembg import remove, new_session
    rgba=np.array(remove(Image.fromarray(cv2.cvtColor(img,cv2.COLOR_BGR2RGB)),session=new_session('u2net_human_seg')))
    return (rgba[...,3]>127).astype(np.uint8)
def mask_object(img):
    from rembg import remove, new_session
    rgba=np.array(remove(Image.fromarray(cv2.cvtColor(img,cv2.COLOR_BGR2RGB)),session=new_session('u2net')))
    return (rgba[...,3]>127).astype(np.uint8)
def mask_warm(img, keep=2):
    """skin/warm subject on a pale, low-colour background (frescoes, studio shots)"""
    lab=cv2.cvtColor(img,cv2.COLOR_BGR2LAB).astype(np.float32); L,a,b=lab[...,0],lab[...,1]-128,lab[...,2]-128
    w8=np.clip(cv2.GaussianBlur(a*0.6+b,(0,0),2)*3+100,0,255).astype(np.uint8)
    t,_=cv2.threshold(w8,0,255,cv2.THRESH_BINARY+cv2.THRESH_OTSU); m=(w8>t).astype(np.uint8)
    m[(a>25)&(L<170)]=0
    m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
    gc=np.where(m>0,cv2.GC_PR_FGD,cv2.GC_PR_BGD).astype(np.uint8)
    gc[cv2.erode(m,np.ones((11,11),np.uint8))>0]=cv2.GC_FGD; gc[cv2.dilate(m,np.ones((17,17),np.uint8))==0]=cv2.GC_BGD
    cv2.grabCut(img,gc,None,np.zeros((1,65)),np.zeros((1,65)),5,cv2.GC_INIT_WITH_MASK)
    m=np.where((gc==1)|(gc==3),1,0).astype(np.uint8)
    return keep_largest(m,keep)
def keep_largest(m,k):
    n,lab,st,_=cv2.connectedComponentsWithStats(m)
    if n<=1: return m
    keep=np.argsort(-st[1:,cv2.CC_STAT_AREA])[:k]+1
    return np.isin(lab,keep).astype(np.uint8)

# ---------- tone ----------
def tone_map(img,mask,local=1.0,clahe=3.0,edge_w=0.0,outline_w=0.0,invert=False,smooth=True):
    gray=cv2.cvtColor(img,cv2.COLOR_BGR2GRAY)
    g8=cv2.createCLAHE(clahe,(8,8)).apply(gray)
    if smooth: g8=cv2.bilateralFilter(g8,15,60,15)          # the approved avatar: soft, poster-like tone
    g=g8.astype(np.float32)
    if local>1: g=np.clip(g*local-cv2.GaussianBlur(g,(0,0),6)*(local-1),0,255)
    sel=mask>0 if mask.any() else np.ones_like(mask,bool)
    lo,hi=np.percentile(g[sel],[1,99]); t=np.clip((g-lo)/max(hi-lo,1),0,1)
    D=t if invert else 1-t
    ed=cv2.magnitude(cv2.Sobel(cv2.GaussianBlur(gray.astype(np.float32),(0,0),1.3),cv2.CV_32F,1,0),
                     cv2.Sobel(cv2.GaussianBlur(gray.astype(np.float32),(0,0),1.3),cv2.CV_32F,0,1))
    ed=np.clip(ed/max(np.percentile(ed[sel],96),1e-3),0,1)
    ol=(mask-cv2.erode(mask,np.ones((3,3),np.uint8))).astype(np.float32)
    return np.clip(D+edge_w*ed,0,1), ol*outline_w

# ---------- word streams ----------
def build_stream(items,sep):
    text='';cats=[]
    for w,c in items:
        text+=w; cats+= [c]*len(w)
        text+=sep; cats+=['sep']*len(sep)
    return text,cats

REF_CHH=2048/72   # letter height of the approved avatar; all weights are defined at this size
# Weight presets. ladder = [(above v, font style, stroke px at REF_CHH)], first entry is the floor.
#   avatar : reproduces the approved restaurant-light avatar (DejaVu, bold + strokes) -- reference only
#   light  : the identity default, JetBrains Mono true weights, ~20% less ink than 'avatar'
WEIGHTS={
 'avatar':dict(family='dejavu',gamma=1.5,ladder=[(0,'Regular',0),(0.35,'Bold',0),(0.5,'Bold',1),(0.75,'Bold',2)]),
}
import json as _j
_wp=os.path.join(HERE,'weights.json')
if os.path.exists(_wp): WEIGHTS.update(_j.load(open(_wp)))
def render(args):
    ident=json.load(open(args.identity))
    pal={k:hx(v) for k,v in ident['palette'].items()}
    catcol={k:pal[v] for k,v in ident['category_colors'].items()}
    img=cv2.imread(args.image, cv2.IMREAD_UNCHANGED)
    alpha=None
    if img.ndim==3 and img.shape[2]==4: alpha=(img[...,3]>127).astype(np.uint8); img=img[...,:3]
    if args.crop:
        x0,y0,x1,y1=[int(v) for v in args.crop.split(',')]; img=img[y0:y1,x0:x1]
        if alpha is not None: alpha=alpha[y0:y1,x0:x1]
    if args.mask=='person': mask=mask_person(img)
    elif args.mask=='object': mask=mask_object(img)
    elif args.mask=='warm': mask=mask_warm(img,keep=max(1,len(args.regions.split(','))) if args.regions else 2)
    elif args.mask=='alpha' and alpha is not None: mask=alpha
    elif args.mask=='none': mask=np.ones(img.shape[:2],np.uint8)
    elif os.path.exists(args.mask): mask=(cv2.imread(args.mask,0)>127).astype(np.uint8)
    else: raise SystemExit('unknown --mask')
    if args.erode: mask=cv2.erode(mask,np.ones((args.erode,args.erode),np.uint8))
    D,OL=tone_map(img,mask,local=args.local,clahe=args.clahe,edge_w=args.edge,outline_w=args.outline,invert=args.invert,smooth=not args.sharp)
    W,H=[int(v) for v in args.size.split('x')]
    rows=args.rows; chh=H/rows; cw=chh*0.62; cols=int(round(W/cw)); cw=W/cols
    # fit image into the canvas ('cover' = fill and crop centre)
    ih,iw=mask.shape
    if args.fit=='stretch': sc=W/iw; scy=H/ih          # fill exactly (small aspect corrections only)
    else: sc=max(W/iw,H/ih) if args.fit=='cover' else min(W/iw,H/ih); scy=sc
    nw,nh=iw*sc,ih*scy; ox=(W-nw)/2; oy=(H-nh)/2
    def to_grid(a):
        big=np.zeros((H,W),np.float32)
        r=cv2.resize(a.astype(np.float32),(int(round(nw)),int(round(nh))),interpolation=cv2.INTER_AREA)
        xa,ya=int(round(ox)),int(round(oy)); xs,ys=max(0,-xa),max(0,-ya); xb,yb=max(0,xa),max(0,ya)
        w=min(r.shape[1]-xs,W-xb); h=min(r.shape[0]-ys,H-yb); big[yb:yb+h,xb:xb+w]=r[ys:ys+h,xs:xs+w]
        return cv2.resize(big,(cols,rows),interpolation=cv2.INTER_AREA)
    M=to_grid(mask); T=to_grid(D*mask); O=to_grid(OL)
    # regions: separate subjects (left to right) get separate streams
    region_names=args.regions.split(',') if args.regions else ['default']
    n,lab,st,_=cv2.connectedComponentsWithStats(mask)
    order=np.argsort([st[i,0] for i in range(1,n)])+1 if n>1 else []
    RG=np.full((rows,cols),-1)
    if len(region_names)>1 and n>2:
        stack=np.stack([to_grid((lab==order[i]).astype(np.uint8)) for i in range(min(len(order),len(region_names)))])
        RG=np.argmax(stack,0)
    else: RG[:]=0
    streams=[build_stream(ident['streams'].get(r,ident['streams']['default']),ident['separator']) for r in region_names]
    k=[0]*len(streams)
    # strength: same curve as the approved portrait
    V=np.where(M>0.05,T/np.maximum(M,1e-3),0)
    WP=WEIGHTS[args.weight]
    gamma=args.gamma if args.gamma else WP['gamma']
    V=np.clip((V-args.lo)/args.span,0,1)**gamma
    if args.outline>0:   # soft contour: the outer ring of letter cells is lifted to a mid tone so pale subjects keep their silhouette
        Mb=(M>=0.45).astype(np.uint8); ring=(Mb-cv2.erode(Mb,np.ones((3,3),np.uint8)))>0
        V=np.where(ring,np.maximum(V,args.outline),V)
    grid=np.full((rows,cols),'.',dtype='<U1')
    f=max(1.0,REF_CHH/chh); RW,RH=int(round(W*f)),int(round(H*f)); rchh=RH/rows; rcw=RW/cols
    img_out=Image.new('RGB',(RW,RH),tuple(int(v) for v in pal['paper'])); d=ImageDraw.Draw(img_out)
    paper=pal['paper']; ink=pal['ink']; kf=rchh/REF_CHH
    LAD=[(t,ImageFont.truetype(font_path(WP['family'],st),int(rchh)),(int(round(sp*kf)) if sp else 0)) for t,st,sp in WP['ladder']]
    def pick(v):
        r=LAD[0]
        for e in LAD[1:]:
            if v>e[0]: r=e
        return r[1],r[2]
    for y in range(rows):
        for x in range(cols):
            if M[y,x]<0.45: continue
            ri=int(RG[y,x]) if len(streams)>1 else 0
            text,cats=streams[ri]; p=k[ri]%len(text); ch=text[p]; cat=cats[p]; k[ri]+=1
            v=float(V[y,x]); grid[y,x]=B36[min(35,int(round(v*35)))]
            if ch==' ' or v<args.cut: continue
            base=catcol.get(cat,ink)
            if cat in ('skill','client'):           # colour in the mid-tones, ink in the darks
                wgt=1-min(1,max(0,(v-0.45)/0.35)); base=base if wgt>0.66 else (base*0.5+ink*0.5 if wgt>0.2 else ink)
            col=tuple(int(c) for c in paper+(base-paper)*min(1,0.03+0.97*v))
            fnt,sw=pick(v)
            d.text(((x+.5)*rcw,(y+.5)*rchh),ch,font=fnt,fill=col,anchor='mm',stroke_width=sw,stroke_fill=col)
    if args.spark and len(streams)>1 and n>2:
        A=np.argwhere(lab==order[0]); Bp=np.argwhere(lab==order[1])
        As=A[A[:,1]>A[:,1].max()-30]; Bs=Bp[Bp[:,1]<Bp[:,1].min()+30]
        best=min(((np.abs(Bs-q).sum(1).min(),q,Bs[np.abs(Bs-q).sum(1).argmin()]) for q in As[::2]),key=lambda z:z[0])
        gy=((best[1][0]+best[2][0])/2*scy+oy)*f; gx=((best[1][1]+best[2][1])/2*sc+ox)*f; r=rchh*0.55
        d.rectangle((gx-r,gy-r,gx+r,gy+r),fill=tuple(int(v) for v in pal['mint']))
    if f>1: img_out=img_out.resize((W,H),Image.LANCZOS)
    img_out.save(args.out)
    open(os.path.splitext(args.out)[0]+'.grid.txt','w').write('\n'.join(''.join(r) for r in grid))
    return img_out

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('image'); ap.add_argument('out')
    ap.add_argument('--identity',default=os.path.join(HERE,'identity.json'))
    ap.add_argument('--size',default='2048x2048'); ap.add_argument('--rows',type=int,default=72)
    ap.add_argument('--mask',default='person',help='person | object | warm | alpha | none | path/to/mask.png')
    ap.add_argument('--regions',default='',help='comma list of stream names, left to right (e.g. design,development)')
    ap.add_argument('--crop',default='',help='x0,y0,x1,y1 in source pixels')
    ap.add_argument('--fit',default='cover',choices=['cover','contain','stretch'])
    ap.add_argument('--invert',action='store_true',help='light letters on a dark surface')
    ap.add_argument('--erode',type=int,default=5)
    ap.add_argument('--local',type=float,default=1.0,help='>1 adds local contrast (unsharp)'); ap.add_argument('--clahe',type=float,default=3.0)
    ap.add_argument('--sharp',action='store_true',help='skip the bilateral smoothing (busy, photographic tone)')
    ap.add_argument('--edge',type=float,default=0.0); ap.add_argument('--outline',type=float,default=0.0,help='0.3-0.45: soft one-letter contour for pale subjects')
    ap.add_argument('--lo',type=float,default=0.12); ap.add_argument('--span',type=float,default=0.7)
    ap.add_argument('--gamma',type=float,default=0,help='override the weight preset gamma'); ap.add_argument('--cut',type=float,default=0.03)
    ap.add_argument('--weight',default='light',choices=list(WEIGHTS))
    ap.add_argument('--spark',action='store_true',help='mint block in the gap between two regions')
    render(ap.parse_args())
if __name__=='__main__': main()
