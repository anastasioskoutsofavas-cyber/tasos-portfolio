import { describe, expect, it } from "vitest";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { imageSize } from "@/lib/image-size";

const publicDir = new URL("../../public/", import.meta.url).pathname;
const webps = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? webps(p) : f.endsWith(".webp") ? [p] : [];
  });

describe("imageSize", () => {
  it("reads the same width and height as sharp for every picture the site serves", async () => {
    const files = webps(publicDir);
    expect(files.length).toBeGreaterThan(30);
    for (const file of files) {
      const { width, height } = await sharp(file).metadata();
      expect(imageSize("/" + file.slice(publicDir.length)), file).toEqual({ width, height });
    }
  });

  it("refuses a file it cannot read rather than guessing", () => {
    expect(() => imageSize("/og.png")).toThrow(/WebP/);
  });
});
