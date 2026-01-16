import { env } from "@devblitz-v1/env/server";
import {
    S3Client,
    PutObjectCommand,
    GetObjectCommand,
    HeadObjectCommand,
    DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const REGION = env.AWS_REGION; // Set to 'auto' for Cloudflare R2
const ENDPOINT = env.AWS_ENDPOINT; // Set to 'https://<your-account-id>.r2.cloudflarestorage.com' for Cloudflare R2
const FORCE_PATH_STYLE = env.AWS_FORCE_PATH_STYLE === true;
const BUCKET = env.AWS_BUCKET_NAME;

type PresignUploadInput = {
    key: string;
    contentType: string;
    expiresIn?: number;
    maxBytes?: number;
    // Note: Cloudflare R2 encrypts data at rest by default, so encryption parameter is not needed
};

type PresignDownloadInput = {
    key: string;
    expiresIn?: number;
    responseContentType?: string;
    responseContentDisposition?: string;
};

export const s3 = new S3Client({
    region: REGION,
    endpoint: ENDPOINT,
    forcePathStyle: FORCE_PATH_STYLE,
    credentials:
        env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY
            ? {
                  accessKeyId: env.AWS_ACCESS_KEY_ID!,
                  secretAccessKey: env.AWS_SECRET_ACCESS_KEY!,
              }
            : undefined,
});

export async function presignUpload({
    key,
    contentType,
    expiresIn = 60,
}: PresignUploadInput) {
    // Cloudflare R2 encrypts data at rest by default
    // ServerSideEncryption parameter is not supported/needed for R2
    const commandParams: any = {
        Bucket: BUCKET,
        Key: key,
        ContentType: contentType,
    };
    const command = new PutObjectCommand(commandParams);
    const url = await getSignedUrl(s3, command, { expiresIn });
    return { url, key, bucket: BUCKET, region: REGION, expiresIn };
}

export async function presignDownload({
    key,
    expiresIn,
    responseContentDisposition,
    responseContentType,
}: PresignDownloadInput) {
    const getParams: any = {
        Bucket: BUCKET,
        Key: key,
    };
    if (responseContentType)
        getParams.ResponseContentType = responseContentType;
    if (responseContentDisposition)
        getParams.ResponseContentDisposition = responseContentDisposition;
    const command = new GetObjectCommand(getParams);
    const url = await getSignedUrl(s3, command, { expiresIn });
    return { url, key, bucket: BUCKET, region: REGION, expiresIn };
}

export async function deleteObject(key: string) {
    await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}

export async function headObject(key: string) {
    return s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));
}