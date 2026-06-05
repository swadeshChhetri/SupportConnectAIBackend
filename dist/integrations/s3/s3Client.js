import { S3Client, PutObjectCommand, } from "@aws-sdk/client-s3";
export const s3 = new S3Client({
    region: process.env.AWS_REGION,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
});
export const uploadToS3 = async (bucket, key, body, mimeType) => {
    const command = new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: body,
        ContentType: mimeType,
    });
    await s3.send(command);
    return `https://${bucket}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
};
