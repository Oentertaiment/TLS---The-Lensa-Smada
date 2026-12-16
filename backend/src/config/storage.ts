import {
  DeleteObjectCommand,
  HeadBucketCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { AppEnv } from './env.js';

export interface PutObjectInput {
  key: string;
  body: Buffer;
  contentType: string;
  cacheControl?: string;
}

export interface HeadObjectResult {
  exists: boolean;
  contentLength?: number;
  contentType?: string;
}

export interface StorageHealthResult {
  ok: boolean;
  latencyMs: number;
  bucket: string;
  error?: string;
}

export interface ObjectStorageClient {
  putObject(input: PutObjectInput): Promise<{ key: string; publicUrl: string }>;
  deleteObject(key: string): Promise<void>;
  headObject(key: string): Promise<HeadObjectResult>;
  createPresignedPutUrl(input: {
    key: string;
    contentType: string;
    contentLength: number;
    expiresInSeconds?: number;
  }): Promise<{ uploadUrl: string; publicUrl: string; expiresInSeconds: number }>;
  getPublicUrl(key: string): string;
  checkHealth(): Promise<StorageHealthResult>;
}

export const IMMUTABLE_CACHE_CONTROL = 'public, max-age=31536000, immutable';

export function createS3StorageClient(env: AppEnv): ObjectStorageClient {
  const client = new S3Client({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
  });

  const bucket = env.S3_BUCKET;
  const publicBaseUrl = env.S3_PUBLIC_BASE_URL.replace(/\/+$/, '');

  const getPublicUrl = (key: string): string => {
    const normalizedKey = key.replace(/^\/+/, '');
    return `${publicBaseUrl}/${normalizedKey}`;
  };

  return {
    async putObject(input: PutObjectInput) {
      await client.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: input.key,
          Body: input.body,
          ContentType: input.contentType,
          CacheControl: input.cacheControl ?? IMMUTABLE_CACHE_CONTROL,
        }),
      );
      return {
        key: input.key,
        publicUrl: getPublicUrl(input.key),
      };
    },

    async deleteObject(key: string) {
      await client.send(
        new DeleteObjectCommand({
          Bucket: bucket,
          Key: key,
        }),
      );
    },

    async headObject(key: string): Promise<HeadObjectResult> {
      try {
        const res = await client.send(
          new HeadObjectCommand({
            Bucket: bucket,
            Key: key,
          }),
        );
        return {
          exists: true,
          contentLength: res.ContentLength,
          contentType: res.ContentType,
        };
      } catch (err: unknown) {
        const statusCode =
          typeof err === 'object' &&
          err !== null &&
          '$metadata' in err &&
          typeof (err as { $metadata?: { httpStatusCode?: number } }).$metadata
            ?.httpStatusCode === 'number'
            ? (err as { $metadata: { httpStatusCode: number } }).$metadata
                .httpStatusCode
            : undefined;
        if (statusCode === 404) {
          return { exists: false };
        }
        throw err;
      }
    },

    async createPresignedPutUrl({
      key,
      contentType,
      contentLength,
      expiresInSeconds = 300,
    }) {
      const command = new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        ContentType: contentType,
        ContentLength: contentLength,
        CacheControl: IMMUTABLE_CACHE_CONTROL,
      });
      const uploadUrl = await getSignedUrl(client, command, {
        expiresIn: expiresInSeconds,
      });
      return {
        uploadUrl,
        publicUrl: getPublicUrl(key),
        expiresInSeconds,
      };
    },

    getPublicUrl,

    async checkHealth(): Promise<StorageHealthResult> {
      const started = Date.now();
      try {
        await client.send(new HeadBucketCommand({ Bucket: bucket }));
        return {
          ok: true,
          latencyMs: Date.now() - started,
          bucket,
        };
      } catch (err: unknown) {
        const statusCode =
          typeof err === 'object' &&
          err !== null &&
          '$metadata' in err &&
          typeof (err as { $metadata?: { httpStatusCode?: number } }).$metadata
            ?.httpStatusCode === 'number'
            ? (err as { $metadata: { httpStatusCode: number } }).$metadata
                .httpStatusCode
            : undefined;
        const errName =
          err instanceof Error ? err.name : '';

        if (
          statusCode === 405 ||
          statusCode === 501 ||
          errName === 'NotImplemented'
        ) {
          try {
            await client.send(
              new ListObjectsV2Command({ Bucket: bucket, MaxKeys: 1 }),
            );
            return {
              ok: true,
              latencyMs: Date.now() - started,
              bucket,
            };
          } catch (fallbackErr: unknown) {
            return {
              ok: false,
              latencyMs: Date.now() - started,
              bucket,
              error:
                fallbackErr instanceof Error
                  ? fallbackErr.message
                  : 'Object storage connection error',
            };
          }
        }

        return {
          ok: false,
          latencyMs: Date.now() - started,
          bucket,
          error:
            err instanceof Error
              ? err.message
              : 'Object storage connection error',
        };
      }
    },
  };
}
