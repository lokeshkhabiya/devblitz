import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { env } from "@devblitz-v1/env/server";

// Cloudflare R2 configuration
// REGION should be set to 'auto' for Cloudflare R2
// ENDPOINT should be set to 'https://<your-account-id>.r2.cloudflarestorage.com' for Cloudflare R2
// FORCE_PATH_STYLE should be true for R2 (defaults to true in env)
const REGION = env.AWS_REGION;
const ENDPOINT = env.AWS_ENDPOINT;
const FORCE_PATH_STYLE = env.AWS_FORCE_PATH_STYLE === true;
const BUCKET = env.AWS_BUCKET_NAME;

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

export async function uploadTestFileToS3(params: {
	contestId: string;
	chapterUuid: string;
	version: number;
	content: string;
}) {
	const { contestId, chapterUuid, version, content } = params;

	const key = `contests/${contestId}/chapters/${chapterUuid}/v${version}/tests.test.ts`;

	const command = new PutObjectCommand({
		Bucket: BUCKET,
		Key: key,
		Body: content,
		ContentType: "text/typescript",
	});

	await s3.send(command);
	
	console.log(`✅ Uploaded test file to R2: ${key}`);
	
	return key;
}