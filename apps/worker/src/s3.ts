import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { join } from "path"
import { env } from "@devblitz-v1/env/server";
import { mkdir, writeFile } from "fs";

const LOCAL_STORAGE_DIR = process.env.TEST_FILES_STORAGE_DIR || join(process.cwd(), "generated-tests");




const REGION = env.AWS_REGION;
const BUCKET = env.AWS_BUCKET_NAME;

export const s3 = new S3Client({
	region: REGION,
	forcePathStyle: env.AWS_FORCE_PATH_STYLE || undefined,
	credentials:
		env.AWS_ACCESS_KEY_ID && env.AWS_SECRET_ACCESS_KEY
			? {
				accessKeyId: env.AWS_ACCESS_KEY_ID!,
				secretAccessKey: env.AWS_SECRET_ACCESS_KEY!,
			}
			: undefined,
});

// export async function uploadTestFileToS3(params: {
// 	contestId: string;
// 	chapterUuid: string;
// 	version: number;
// 	content: string;
// }) {
// 	const { contestId, chapterUuid, version, content } = params;

// 	const key = `contests/${contestId}/chapters/${chapterUuid}/v${version}/tests.test.ts`;

// 	const command = new PutObjectCommand({
// 		Bucket: BUCKET,
// 		Key: key,
// 		Body: content,
// 		ContentType: "text/typescript",
// 	});

// 	await s3.send(command);
// 	return key;
// }

// local

export async function uploadTestFileToS3(params: {
    contestId: string;
    chapterUuid: string;
    version: number;
    content: string;
}) {
    const { contestId, chapterUuid, version, content } = params;

    // Create directory structure: generated-tests/contests/{contestId}/chapters/{chapterUuid}/v{version}/
    const dirPath = join(
        LOCAL_STORAGE_DIR,
        "contests",
        contestId,
        "chapters",
        chapterUuid,
        `v${version}`
    );

    await new Promise<void>((resolve, reject) => {
        mkdir(dirPath, { recursive: true }, (err) => {
            if (err) reject(err);
            else resolve();
        });
    });

    const fileName = "tests.test.ts";
    const filePath = join(dirPath, fileName);

    await new Promise<void>((resolve, reject) => {
        writeFile(filePath, content, "utf-8", (err) => {
            if (err) reject(err);
            else resolve();
        });
    });

    // Return a "key" that looks like S3 key for compatibility
    const key = `contests/${contestId}/chapters/${chapterUuid}/v${version}/tests.test.ts`;
    
    console.log(`✅ Saved test file locally: ${filePath}`);
    
    return key;
}