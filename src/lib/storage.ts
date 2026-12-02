import fs from "node:fs/promises";
import path from "node:path";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_SIZE_BYTES,
} from "@/lib/validation";
import { newId } from "@/lib/utils";
import type { StorageDriver } from "@/db/schema";

const LOCAL_UPLOAD_ROOT = path.resolve(process.cwd(), "data/uploads");

function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET_NAME?.trim();
  const endpoint =
    process.env.R2_ENDPOINT?.trim() ||
    (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : "");

  if (endpoint && accessKeyId && secretAccessKey && bucket) {
    return { endpoint, accessKeyId, secretAccessKey, bucket };
  }
  return null;
}

function createR2Client() {
  const cfg = getR2Config();
  if (!cfg) return null;
  const client = new S3Client({
    region: "auto",
    endpoint: cfg.endpoint,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  });
  return { client, bucket: cfg.bucket };
}

export function sanitizeFileName(name: string): string {
  const base = path.basename(name).replace(/[^a-zA-Z0-9._-]/g, "_");
  return base.slice(0, 120) || "file";
}

export function validateUploadFile(file: { type: string; size: number; name: string }) {
  if (!ALLOWED_UPLOAD_MIME_TYPES.has(file.type)) {
    throw new Error(
      "Định dạng tệp không được hỗ trợ. Chỉ chấp nhận PDF, PNG, JPG, WEBP, TXT, MD, DOCX, PPTX."
    );
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_SIZE_BYTES) {
    throw new Error("Dung lượng tệp phải lớn hơn 0 và không vượt quá 15 MB.");
  }
}

export async function storeAttachmentObject(params: {
  subjectId: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  prefix?: string;
}): Promise<{ storageKey: string; storageDriver: StorageDriver }> {
  const safeName = sanitizeFileName(params.fileName);
  const folder = params.prefix || `subjects/${sanitizeFileName(params.subjectId)}`;
  const storageKey = `${folder}/${newId("file")}-${safeName}`;

  const r2 = createR2Client();
  if (r2) {
    await r2.client.send(
      new PutObjectCommand({
        Bucket: r2.bucket,
        Key: storageKey,
        Body: params.buffer,
        ContentType: params.mimeType,
      })
    );
    return { storageKey, storageDriver: "r2" };
  }

  const targetPath = resolveSafeLocalPath(storageKey);
  await fs.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.writeFile(targetPath, params.buffer);
  return { storageKey, storageDriver: "local" };
}

export async function readAttachmentObject(params: {
  storageKey: string;
  storageDriver: StorageDriver;
}): Promise<Buffer> {
  if (params.storageDriver === "r2") {
    const r2 = createR2Client();
    if (!r2) {
      throw new Error("Cấu hình Cloudflare R2 chưa sẵn sàng để đọc tệp.");
    }
    const resp = await r2.client.send(
      new GetObjectCommand({
        Bucket: r2.bucket,
        Key: params.storageKey,
      })
    );
    if (!resp.Body) {
      throw new Error("Không tìm thấy dữ liệu tệp trên R2.");
    }
    const bytes = await resp.Body.transformToByteArray();
    return Buffer.from(bytes);
  }

  const targetPath = resolveSafeLocalPath(params.storageKey);
  return fs.readFile(targetPath);
}

export async function deleteAttachmentObject(params: {
  storageKey: string;
  storageDriver: StorageDriver;
}): Promise<void> {
  if (params.storageDriver === "r2") {
    const r2 = createR2Client();
    if (!r2) return;
    await r2.client.send(
      new DeleteObjectCommand({
        Bucket: r2.bucket,
        Key: params.storageKey,
      })
    );
    return;
  }

  const targetPath = resolveSafeLocalPath(params.storageKey);
  await fs.rm(targetPath, { force: true });
}

const INLINE_PREVIEW_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "text/plain",
  "text/markdown",
]);

export function canPreviewInline(mimeType: string): boolean {
  return INLINE_PREVIEW_MIME_TYPES.has(mimeType);
}

export function buildAttachmentResponseHeaders(params: {
  fileName: string;
  mimeType: string;
  inline: boolean;
}): HeadersInit {
  const safeFileName = sanitizeFileName(params.fileName);
  const allowInline = params.inline && canPreviewInline(params.mimeType);
  const contentType =
    allowInline && params.mimeType === "text/markdown"
      ? "text/plain; charset=utf-8"
      : params.mimeType;

  return {
    "Content-Type": contentType,
    "Content-Disposition": `${
      allowInline ? "inline" : "attachment"
    }; filename="${safeFileName}"`,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
  };
}

function resolveSafeLocalPath(storageKey: string): string {
  const normalized = path.normalize(storageKey).replace(/^(\.\.(\/|\\|$))+/, "");
  const resolved = path.resolve(LOCAL_UPLOAD_ROOT, normalized);
  if (!resolved.startsWith(LOCAL_UPLOAD_ROOT + path.sep)) {
    throw new Error("Đường dẫn tệp không hợp lệ.");
  }
  return resolved;
}
