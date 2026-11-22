import { randomBytes } from "crypto";
import { db } from "./db";

/**
 * Private file storage in Postgres (StoredFile table), so it works on serverless hosts like Vercel
 * where the disk is read-only. Files are never public: they are served only through the
 * authorised /api/files/[key] route. For heavy volume, swap these two functions for S3 or
 * Cloudinary (authenticated delivery); the rest of the app only uses the returned `key`.
 */
const SIGNATURES: { mime: string; ext: string; test: (b: Buffer) => boolean }[] = [
  { mime: "image/jpeg", ext: "jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/png", ext: "png", test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: "application/pdf", ext: "pdf", test: (b) => b.subarray(0, 5).toString() === "%PDF-" },
];

export const MAX_BYTES = 4 * 1024 * 1024; // stays under Vercel's ~4.5MB request limit

export async function saveUpload(file: File, opts: { imagesOnly?: boolean } = {}) {
  if (file.size === 0 || file.size > MAX_BYTES) throw new UploadError("File must be between 1 byte and 4MB");
  const buf = Buffer.from(await file.arrayBuffer());
  // Trust the file's bytes, not the client-supplied name or MIME type.
  const kind = SIGNATURES.find((s) => s.test(buf));
  if (!kind || (opts.imagesOnly && kind.mime === "application/pdf")) {
    throw new UploadError(opts.imagesOnly ? "Only JPG or PNG images are allowed" : "Only JPG, PNG or PDF files are allowed");
  }
  const key = `${randomBytes(16).toString("hex")}.${kind.ext}`;
  await db.storedFile.create({ data: { key, mime: kind.mime, data: buf } });
  return { key, mime: kind.mime, buffer: buf };
}

export async function readUpload(key: string) {
  if (!/^[a-f0-9]{32}\.(jpg|png|pdf)$/.test(key)) return null;
  const f = await db.storedFile.findUnique({ where: { key } });
  return f ? { buffer: Buffer.from(f.data), mime: f.mime } : null;
}

export class UploadError extends Error {}
