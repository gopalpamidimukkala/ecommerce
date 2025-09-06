import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "bun";

const r2 = new S3Client({
    region: "auto",
    endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY ? {
        accessKeyId: env.R2_ACCESS_KEY_ID,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY
    } : undefined
});

export async function signPutUrl(key:string, contentType: string, expiresIn = 300) {
    const cmd = new PutObjectCommand({ Bucket: env.R2_BUCKET, Key: key, ContentType: contentType});
    return getSignedUrl(r2, cmd, { expiresIn });
}

export async function signGetUrl(key:string, expiresIn = 300) {
    const cmd = new GetObjectCommand({Bucket: env.R2_BUCKET, Key: key})
    return getSignedUrl(r2, cmd, { expiresIn });
}