import { afterEach, expect, it, vi } from "vitest";
import { AbortMultipartUploadCommand, DeleteObjectCommand, ListMultipartUploadsCommand, ListObjectsV2Command, ListObjectVersionsCommand, S3Client } from "@aws-sdk/client-s3";
import { deletionObjectStore } from "./deletion-object-store.js";

const env = { S3_ENDPOINT: "http://127.0.0.1:1", S3_BUCKET: "synthetic", S3_REGION: "us-east-1", S3_ACCESS_KEY: "synthetic", S3_SECRET_KEY: "synthetic", S3_FORCE_PATH_STYLE: true };
afterEach(() => vi.restoreAllMocks());
it("removes more than one page of versions and uploads without stale continuation markers", async () => {
  const prefix = "drive/00000000-0000-4000-8000-000000000001/";
  const versions = Array.from({ length: 1001 }, (_, index) => ({ Key: `${prefix}file`, VersionId: String(index) }));
  const uploads = Array.from({ length: 1001 }, (_, index) => ({ Key: `${prefix}file`, UploadId: String(index) }));
  vi.spyOn(S3Client.prototype, "send").mockImplementation(async (command: unknown) => {
    if (command instanceof ListObjectVersionsCommand) { expect(command.input.KeyMarker).toBeUndefined(); return { Versions: versions.slice(0, 1000), IsTruncated: versions.length > 1000 }; }
    if (command instanceof DeleteObjectCommand) { versions.splice(versions.findIndex(v => v.VersionId === command.input.VersionId), 1); return {}; }
    if (command instanceof ListMultipartUploadsCommand) { expect(command.input.KeyMarker).toBeUndefined(); return { Uploads: uploads.slice(0, 1000), IsTruncated: uploads.length > 1000 }; }
    if (command instanceof AbortMultipartUploadCommand) { uploads.splice(uploads.findIndex(v => v.UploadId === command.input.UploadId), 1); return {}; }
    if (command instanceof ListObjectsV2Command) return {};
    throw new Error("Unexpected command");
  });
  const store = deletionObjectStore(env);
  try { await store.removeAllVersions([prefix]); await store.assertAbsent([prefix]); expect(versions).toHaveLength(0); expect(uploads).toHaveLength(0); }
  finally { store.close(); }
});
it.each(["Versions", "DeleteMarkers", "Uploads"])("blocks resurrection represented by %s", async field => {
  vi.spyOn(S3Client.prototype, "send").mockResolvedValue({ [field]: [{ Key: "synthetic" }] } as never);
  const store = deletionObjectStore(env);
  try { await expect(store.assertAbsent(["drive/synthetic/"])).rejects.toThrow("storage present"); }
  finally { store.close(); }
});
it("does not turn a storage authorization failure into an empty-bucket receipt", async () => {
  vi.spyOn(S3Client.prototype, "send").mockRejectedValue(new Error("AccessDenied"));
  const store = deletionObjectStore(env);
  try { await expect(store.assertAbsent(["drive/synthetic/"])).rejects.toThrow("AccessDenied"); }
  finally { store.close(); }
});
it("refuses incomplete empty-looking storage pages", async () => {
  vi.spyOn(S3Client.prototype, "send").mockResolvedValue({ IsTruncated: true } as never);
  const store = deletionObjectStore(env);
  try { await expect(store.assertAbsent(["drive/synthetic/"])).rejects.toThrow("inspection incomplete"); }
  finally { store.close(); }
});
