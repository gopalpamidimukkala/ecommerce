import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const client = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!
  }
});

export async function signPutUrl(params: {
  key: string;
  contentType: string;
  expiresIn?: number;
}) {
  const command = new PutObjectCommand({
    Bucket: process.env.R2_BUCKET!,
    Key: params.key,
    ContentType: params.contentType,
    CacheControl: "public, max-age=31536000, immutable"
  });
  const url = await getSignedUrl(client, command, {
    expiresIn: params.expiresIn ?? 600 // 10 mins
  });
  return { url };
}

export function publicUrl(key: string) {
    const base = process.env.R2_PUBLIC_BASE_URL;
    if (!base) return key; // fallback: return key if base missing
    return `${base.replace(/\/$/, "")}/${key.replace(/^\//, "")}`;
}

export async function deleteObject(key: string) {
    const cmd = new DeleteObjectCommand({ Bucket: process.env.R2_BUCKET!, Key: key });
    await client.send(cmd);
    return true;
}
