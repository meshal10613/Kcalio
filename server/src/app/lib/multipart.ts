import type { FastifyRequest } from "fastify";
import { BadRequestError } from "./errors";
import { MAX_IMAGE_BYTES } from "./images";

export interface ParsedMultipartPayload {
  fields: Record<string, string>;
  imageBuffer: Buffer | null;
}

export async function parseMultipartOrJson(
  request: FastifyRequest
): Promise<ParsedMultipartPayload> {
  if (!request.isMultipart()) {
    const raw = (request.body ?? {}) as Record<string, unknown>;
    const fields: Record<string, string> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (v !== undefined && v !== null) {
        fields[k] = String(v);
      }
    }
    return { fields, imageBuffer: null };
  }

  const fields: Record<string, string> = {};
  let imageBuffer: Buffer | null = null;

  for await (const part of request.parts()) {
    if (part.type === "file") {
      if (part.fieldname !== "image") {
        // Drain unexpected file streams to avoid hanging
        await part.toBuffer();
        continue;
      }
      const buf = await part.toBuffer();
      if (buf.length > MAX_IMAGE_BYTES) {
        throw new BadRequestError("Image file must be 5 MB or smaller.");
      }
      if (buf.length > 0) {
        imageBuffer = buf;
      }
    } else {
      fields[part.fieldname] = String(part.value ?? "");
    }
  }

  return { fields, imageBuffer };
}
