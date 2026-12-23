import sharp from "sharp";
import { BadRequestError } from "./errors";

export type SupportedImageFormat = "jpeg" | "png" | "webp";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Inspects file magic bytes to verify the payload is genuinely JPEG, PNG, or WebP.
 * Rejects SVG, HTML, executables (.exe), and other spoofed extensions.
 */
export function validateImageMagicBytes(
  buffer: Buffer
): SupportedImageFormat | null {
  if (!buffer || buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "png";
  }

  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }

  return null;
}

export async function processFoodImage(buffer: Buffer): Promise<{
  fullBuffer: Buffer;
  thumbBuffer: Buffer;
}> {
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new BadRequestError("Image file must be 5 MB or smaller.");
  }

  const format = validateImageMagicBytes(buffer);
  if (!format) {
    throw new BadRequestError(
      "Invalid image file. Only JPEG, PNG, and WebP images are allowed."
    );
  }

  try {
    // .rotate() fixes EXIF orientation; omitting .withMetadata() strips EXIF/IPTC/XMP metadata
    const base = sharp(buffer, { failOn: "error" }).rotate();

    const [fullBuffer, thumbBuffer] = await Promise.all([
      base
        .clone()
        .resize({ width: 1200, withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer(),
      base
        .clone()
        .resize({ width: 320, height: 320, fit: "cover" })
        .webp({ quality: 80 })
        .toBuffer(),
    ]);

    return { fullBuffer, thumbBuffer };
  } catch {
    throw new BadRequestError(
      "Could not decode image. Please upload a valid JPEG, PNG, or WebP file."
    );
  }
}
