import type {
  HeadObjectResult,
  ObjectStorageClient,
  PutObjectInput,
  StorageHealthResult,
} from '../../src/config/storage.js';

export interface StoredMemoryObject {
  key: string;
  body: Buffer;
  contentType: string;
  cacheControl?: string;
}

export class InMemoryStorageClient implements ObjectStorageClient {
  public readonly objects = new Map<string, StoredMemoryObject>();
  public readonly bucket = 'tls-media';
  public readonly publicBaseUrl = 'http://localhost:9000/tls-media';
  public healthy = true;

  getPublicUrl(key: string): string {
    return `${this.publicBaseUrl}/${key.replace(/^\/+/, '')}`;
  }

  async putObject(
    input: PutObjectInput,
  ): Promise<{ key: string; publicUrl: string }> {
    this.objects.set(input.key, {
      key: input.key,
      body: Buffer.from(input.body),
      contentType: input.contentType,
      cacheControl: input.cacheControl,
    });
    return {
      key: input.key,
      publicUrl: this.getPublicUrl(input.key),
    };
  }

  async deleteObject(key: string): Promise<void> {
    this.objects.delete(key);
  }

  async headObject(key: string): Promise<HeadObjectResult> {
    const obj = this.objects.get(key);
    if (!obj) {
      return { exists: false };
    }
    return {
      exists: true,
      contentLength: obj.body.length,
      contentType: obj.contentType,
    };
  }

  async createPresignedPutUrl(input: {
    key: string;
    contentType: string;
    contentLength: number;
    expiresInSeconds?: number;
  }): Promise<{
    uploadUrl: string;
    publicUrl: string;
    expiresInSeconds: number;
  }> {
    const expiresInSeconds = input.expiresInSeconds ?? 300;
    return {
      uploadUrl: `http://localhost:9000/${this.bucket}/${input.key}?X-Amz-Expires=${expiresInSeconds}&X-Amz-Signature=test`,
      publicUrl: this.getPublicUrl(input.key),
      expiresInSeconds,
    };
  }

  async checkHealth(): Promise<StorageHealthResult> {
    return {
      ok: this.healthy,
      latencyMs: 1,
      bucket: this.bucket,
      ...(this.healthy ? {} : { error: 'Simulated storage outage' }),
    };
  }
}
