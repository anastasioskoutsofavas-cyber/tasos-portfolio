import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The width and height of a WebP picture under public/, read from its header at build time, so every
 * <img> can declare its size and nothing on the page jumps as pictures load. `src` is the served path,
 * e.g. "/work/samothraki/home.webp". Throws on anything that is not a WebP rather than guessing.
 */
export function imageSize(src: string): { width: number; height: number } {
  const b = readFileSync(join(process.cwd(), "public", src));
  if (b.toString("ascii", 0, 4) !== "RIFF" || b.toString("ascii", 8, 12) !== "WEBP") {
    throw new Error(`imageSize reads WebP only: ${src}`);
  }
  const chunk = b.toString("ascii", 12, 16);
  if (chunk === "VP8X") {
    // Extended format: 24-bit width and height, each stored minus one.
    return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
  }
  if (chunk === "VP8 ") {
    // Lossy: 14-bit width and height after the frame's start code.
    return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff };
  }
  if (chunk === "VP8L") {
    // Lossless: 14-bit width and height, each minus one, packed after the signature byte.
    const bits = b.readUInt32LE(21);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
  }
  throw new Error(`imageSize reads WebP only, and this one has an unknown "${chunk}" chunk: ${src}`);
}
