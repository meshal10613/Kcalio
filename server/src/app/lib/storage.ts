import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { env } from "../config/env";

export interface SavedImagePair {
  imageUrl: string;
  thumbUrl: string;
}

export interface StorageService {
  savePair(
    fullBuffer: Buffer,
    thumbBuffer: Buffer,
    prefix?: string
  ): Promise<SavedImagePair>;
  deleteByUrls(...urls: Array<string | null | undefined>): Promise<void>;
}

export class LocalStorageService implements StorageService {
  public readonly rootDir: string;
  private readonly publicBaseUrl: string;

  constructor(
    uploadDir = env.UPLOAD_DIR,
    publicBaseUrl = env.IMAGE_PUBLIC_BASE_URL_RESOLVED
  ) {
    this.rootDir = path.resolve(process.cwd(), uploadDir);
    this.publicBaseUrl = publicBaseUrl.replace(/\/+$/, "");
  }

  async savePair(
    fullBuffer: Buffer,
    thumbBuffer: Buffer,
    prefix = "foods"
  ): Promise<SavedImagePair> {
    const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, "") || "foods";
    const id = crypto.randomUUID();
    const fullName = `${safePrefix}-${id}.webp`;
    const thumbName = `${safePrefix}-${id}-thumb.webp`;

    await fs.mkdir(this.rootDir, { recursive: true });
    await Promise.all([
      fs.writeFile(path.join(this.rootDir, fullName), fullBuffer),
      fs.writeFile(path.join(this.rootDir, thumbName), thumbBuffer),
    ]);

    return {
      imageUrl: `${this.publicBaseUrl}/${fullName}`,
      thumbUrl: `${this.publicBaseUrl}/${thumbName}`,
    };
  }

  async deleteByUrls(...urls: Array<string | null | undefined>): Promise<void> {
    for (const rawUrl of urls) {
      if (!rawUrl) continue;
      try {
        const filename = path.basename(new URL(rawUrl, "http://localhost").pathname);
        if (!filename || filename.includes("..") || !/^[a-zA-Z0-9._-]+$/.test(filename)) {
          continue;
        }
        const fullPath = path.join(this.rootDir, filename);
        if (!fullPath.startsWith(this.rootDir)) continue;
        await fs.unlink(fullPath).catch(() => undefined);
      } catch {
        // Ignore invalid URLs or already-deleted files
      }
    }
  }
}

export class S3StorageService implements StorageService {
  private readonly client: S3Client;
  private readonly bucket: string;
  private readonly publicBaseUrl: string;

  constructor() {
    this.bucket = env.S3_BUCKET;
    this.publicBaseUrl = (
      env.S3_PUBLIC_URL ||
      (env.S3_ENDPOINT
        ? `${env.S3_ENDPOINT.replace(/\/+$/, "")}/${env.S3_BUCKET}`
        : `https://${env.S3_BUCKET}.s3.${env.S3_REGION}.amazonaws.com`)
    ).replace(/\/+$/, "");

    this.client = new S3Client({
      region: env.S3_REGION,
      ...(env.S3_ENDPOINT ? { endpoint: env.S3_ENDPOINT } : {}),
      forcePathStyle: env.S3_FORCE_PATH_STYLE === "true",
      ...(env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
        ? {
            credentials: {
              accessKeyId: env.S3_ACCESS_KEY_ID,
              secretAccessKey: env.S3_SECRET_ACCESS_KEY,
            },
          }
        : {}),
    });
  }

  async savePair(
    fullBuffer: Buffer,
    thumbBuffer: Buffer,
    prefix = "foods"
  ): Promise<SavedImagePair> {
    const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, "") || "foods";
    const id = crypto.randomUUID();
    const fullKey = `${safePrefix}/${id}.webp`;
    const thumbKey = `${safePrefix}/${id}-thumb.webp`;

    await Promise.all([
      this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: fullKey,
          Body: fullBuffer,
          ContentType: "image/webp",
          CacheControl: "public, max-age=31536000, immutable",
        })
      ),
      this.client.send(
        new PutObjectCommand({
          Bucket: this.bucket,
          Key: thumbKey,
          Body: thumbBuffer,
          ContentType: "image/webp",
          CacheControl: "public, max-age=31536000, immutable",
        })
      ),
    ]);

    return {
      imageUrl: `${this.publicBaseUrl}/${fullKey}`,
      thumbUrl: `${this.publicBaseUrl}/${thumbKey}`,
    };
  }

  async deleteByUrls(...urls: Array<string | null | undefined>): Promise<void> {
    for (const rawUrl of urls) {
      if (!rawUrl || !rawUrl.startsWith(this.publicBaseUrl)) continue;
      const key = rawUrl.slice(this.publicBaseUrl.length).replace(/^\/+/, "");
      if (!key) continue;
      await this.client
        .send(
          new DeleteObjectCommand({
            Bucket: this.bucket,
            Key: key,
          })
        )
        .catch(() => undefined);
    }
  }
}

export function createStorageService(): StorageService {
  if (env.STORAGE_DRIVER === "s3") {
    if (!env.S3_BUCKET.trim() || !env.S3_REGION.trim()) {
      throw new Error(
        "STORAGE_DRIVER=s3 requires S3_BUCKET and S3_REGION to be configured."
      );
    }
    return new S3StorageService();
  }
  return new LocalStorageService();
}
