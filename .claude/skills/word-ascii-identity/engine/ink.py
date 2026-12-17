#!/usr/bin/env python3
"""ink.py -- weight QA. Prints each image's ink coverage, and its % of the first image.
   python3 ink.py ../reference/benchmark-avatar.png out.png   # identity 'light' portraits land at ~75-85%"""
import sys, numpy as np
from PIL import Image
def ink(p):
    a=np.asarray(Image.open(p).convert('L')).astype(np.float32); bg=np.percentile(a,99.5)
    return float(np.clip((bg-a)/(bg-10),0,1).mean())
v=[(p,ink(p)) for p in sys.argv[1:]]
for p,i in v: print(f'{i:.4f}  {i/v[0][1]*100:6.1f}%  {p}')
