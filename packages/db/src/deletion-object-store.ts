import { AbortMultipartUploadCommand, DeleteObjectCommand, ListMultipartUploadsCommand, ListObjectsV2Command, ListObjectVersionsCommand, S3Client } from "@aws-sdk/client-s3";
import type { Env } from "@domi-ops/config";
import type { DeletionObjectStore } from "./deletion-ledger.js";

export function deletionObjectStore(env: Pick<Env, "S3_ENDPOINT" | "S3_REGION" | "S3_ACCESS_KEY" | "S3_SECRET_KEY" | "S3_FORCE_PATH_STYLE" | "S3_BUCKET">): DeletionObjectStore & { close(): void } {
  if (!env.S3_ENDPOINT || !env.S3_ACCESS_KEY || !env.S3_SECRET_KEY || !env.S3_BUCKET) throw new Error("Restore guard requires configured object storage");
  const client = new S3Client({ endpoint: env.S3_ENDPOINT, region: env.S3_REGION, forcePathStyle: env.S3_FORCE_PATH_STYLE,
    credentials: { accessKeyId: env.S3_ACCESS_KEY, secretAccessKey: env.S3_SECRET_KEY } });
  const input = (prefix: string) => ({ Bucket: env.S3_BUCKET, Prefix: prefix });
  return {
    async assertAbsent(prefixes) {
      for (const prefix of prefixes) {
        const [objects, versions, uploads] = await Promise.all([
          client.send(new ListObjectsV2Command({ ...input(prefix), MaxKeys: 1 })),
          client.send(new ListObjectVersionsCommand({ ...input(prefix), MaxKeys: 1 })),
          client.send(new ListMultipartUploadsCommand({ ...input(prefix), MaxUploads: 1 })),
        ]);
        if (objects.Contents?.length || versions.Versions?.length || versions.DeleteMarkers?.length || uploads.Uploads?.length || objects.IsTruncated || versions.IsTruncated || uploads.IsTruncated) throw new Error("Restore blocked: deleted household storage present or inspection incomplete");
      }
    },
    async removeAllVersions(prefixes) {
      for (const prefix of prefixes) {
        // Restart from the first page after mutation; deleted continuation markers are not reused.
        for (;;) {
          const page = await client.send(new ListObjectVersionsCommand({ ...input(prefix), MaxKeys: 1000 }));
          const rows = [...(page.Versions ?? []), ...(page.DeleteMarkers ?? [])];
          if (!rows.length) { if (page.IsTruncated) throw new Error("Invalid storage pagination"); break; }
          for (const row of rows) {
            if (!row.Key?.startsWith(prefix) || !row.VersionId) throw new Error("Invalid deletion object version");
            await client.send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: row.Key, VersionId: row.VersionId }));
          }
        }
        for (;;) {
          const page = await client.send(new ListMultipartUploadsCommand({ ...input(prefix), MaxUploads: 1000 }));
          if (!page.Uploads?.length) { if (page.IsTruncated) throw new Error("Invalid upload pagination"); break; }
          for (const row of page.Uploads) {
            if (!row.Key?.startsWith(prefix) || !row.UploadId) throw new Error("Invalid pending upload");
            await client.send(new AbortMultipartUploadCommand({ Bucket: env.S3_BUCKET, Key: row.Key, UploadId: row.UploadId }));
          }
        }
      }
    },
    close() { client.destroy(); },
  };
}
