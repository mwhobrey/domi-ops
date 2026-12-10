import { createHash, randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { lstat, mkdir, mkdtemp, readFile, readdir, rename, statfs, writeFile } from "node:fs/promises";
import { join, resolve, relative } from "node:path";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { GetBucketAclCommand, GetBucketPolicyCommand, GetObjectCommand, ListMultipartUploadsCommand, ListObjectsV2Command, ListObjectVersionsCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

export const digest = value => createHash("sha256").update(value).digest("hex");
export class BackupError extends Error { constructor(code) { super(code); this.backupCode = code; } }
export function fail(code) { throw new BackupError(code); }
export async function writeReceipt(directory, name, value) {
  const temporary = join(directory, `.receipt-${randomUUID()}`);
  await writeFile(temporary, JSON.stringify(value), { flag: "wx", mode: 0o600 });
  await rename(temporary, join(directory, name));
}
export function endpoint(value, test = false) {
  const url = new URL(value);
  if (url.username || url.password || url.search || url.hash || url.pathname !== "/") fail("INVALID_ENDPOINT");
  if (url.protocol !== "https:" && !(test && url.protocol === "http:" && ["127.0.0.1", "localhost", "source", "archive"].includes(url.hostname))) fail("INSECURE_ENDPOINT");
  return url.origin;
}
export function sourceConfig(env) {
  const origin = endpoint(env.BACKUP_SOURCE_ENDPOINT, env.NODE_ENV === "test"), bucket = env.BACKUP_SOURCE_BUCKET;
  if (!/^[a-z0-9][a-z0-9.-]{2,62}$/.test(bucket ?? "")) fail("INVALID_SOURCE_BUCKET");
  const fingerprint = digest(`${origin}/${bucket}`);
  if (env.BACKUP_SOURCE_FINGERPRINT !== fingerprint) fail("SOURCE_IDENTITY_MISMATCH");
  const maxBytes = Number(env.BACKUP_MAX_BYTES ?? 134217728), maxObjects = Number(env.BACKUP_MAX_OBJECTS ?? 10000);
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > 10737418240 || !Number.isSafeInteger(maxObjects) || maxObjects < 1 || maxObjects > 100000) fail("INVALID_BACKUP_LIMIT");
  return { origin, bucket, fingerprint, maxBytes, maxObjects };
}
export function sourceClient(env, config) {
  if (!env.BACKUP_SOURCE_ACCESS_KEY || !env.BACKUP_SOURCE_SECRET_KEY) fail("SOURCE_CREDENTIALS_REQUIRED");
  return new S3Client({ endpoint: config.origin, region: env.BACKUP_SOURCE_REGION ?? "us-east-1", forcePathStyle: env.BACKUP_SOURCE_PATH_STYLE === "true",
    credentials: { accessKeyId: env.BACKUP_SOURCE_ACCESS_KEY, secretAccessKey: env.BACKUP_SOURCE_SECRET_KEY } });
}
export async function inventory(client, config) {
  const rows = [], tokens = new Set(); let token, bytes = 0;
  do {
    let page;
    try { page = await client.send(new ListObjectsV2Command({ Bucket: config.bucket, ContinuationToken: token })); }
    catch { fail("SOURCE_LIST_FAILED"); }
    for (const item of page.Contents ?? []) {
      if (typeof item.Key !== "string" || !item.ETag || !Number.isSafeInteger(item.Size) || item.Size < 0) fail("INVALID_SOURCE_INVENTORY");
      bytes += item.Size;
      rows.push({ key: item.Key, etag: item.ETag, bytes: item.Size, modified: item.LastModified?.toISOString() ?? null });
      if (bytes > config.maxBytes || rows.length > config.maxObjects) fail("BACKUP_LIMIT_EXCEEDED");
    }
    token = page.IsTruncated ? page.NextContinuationToken : undefined;
    if (page.IsTruncated && (!token || tokens.has(token))) fail("INCOMPLETE_SOURCE_LIST");
    if (token) tokens.add(token);
  } while (token);
  rows.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
  if (new Set(rows.map(row => row.key)).size !== rows.length) fail("DUPLICATE_SOURCE_KEY");
  return { rows, bytes };
}
export async function privateWorkRoot(path) {
  if (!path || resolve(path) !== path) fail("ABSOLUTE_WORK_ROOT_REQUIRED");
  await mkdir(path, { recursive: true, mode: 0o700 });
  if (!(await lstat(path)).isDirectory() || (await lstat(path)).isSymbolicLink()) fail("UNSAFE_WORK_ROOT");
  return path;
}
export async function collect(client, config, workRoot, instanceId) {
  const before = await inventory(client, config), space = await statfs(workRoot);
  if (space.bavail * space.bsize < before.bytes * 2 + 67108864) fail("INSUFFICIENT_STAGING_SPACE");
  const directory = await mkdtemp(join(workRoot, "collect-"));
  await writeFile(join(directory, ".owned"), "domi-file-backup-v1", { mode: 0o600 });
  await mkdir(join(directory, "objects"), { mode: 0o700 });
  const manifest = { version: 1, instanceId, sourceFingerprint: config.fingerprint, createdAt: new Date().toISOString(), objects: [] };
  for (const row of before.rows) {
    const filename = digest(row.key), hash = createHash("sha256"); let bytes = 0;
    let object;
    try { object = await client.send(new GetObjectCommand({ Bucket: config.bucket, Key: row.key, IfMatch: row.etag })); }
    catch { fail("SOURCE_CHANGED_OR_UNREADABLE"); }
    if (!object.Body || object.ETag !== row.etag || object.ContentLength !== row.bytes) fail("SOURCE_CHANGED_OR_UNREADABLE");
    const counter = new Transform({ transform(chunk, _encoding, next) {
      bytes += chunk.length;
      if (bytes > row.bytes) return next(new Error("OBJECT_SIZE_MISMATCH"));
      hash.update(chunk); next(null, chunk);
    } });
    try { await pipeline(object.Body, counter, createWriteStream(join(directory, "objects", filename), { flags: "wx", mode: 0o600 })); }
    catch { fail("SOURCE_STREAM_FAILED"); }
    if (bytes !== row.bytes) fail("OBJECT_SIZE_MISMATCH");
    manifest.objects.push({ ...row, filename, sha256: hash.digest("hex"), contentType: object.ContentType ?? "application/octet-stream", contentEncoding: object.ContentEncoding, contentDisposition: object.ContentDisposition });
  }
  if (JSON.stringify(await inventory(client, config)) !== JSON.stringify(before)) fail("SOURCE_CHANGED_DURING_BACKUP");
  await writeFile(join(directory, "manifest.json"), JSON.stringify(manifest), { mode: 0o600 });
  return { directory, manifest, bytes: before.bytes };
}
export async function verifyFiles(directory, instanceId, fingerprint) {
  const manifest = JSON.parse(await readFile(join(directory, "manifest.json"), "utf8"));
  if (manifest.version !== 1 || manifest.instanceId !== instanceId || manifest.sourceFingerprint !== fingerprint || !Array.isArray(manifest.objects)) fail("RESTORED_MANIFEST_IDENTITY_MISMATCH");
  const filenames = new Set(); let bytes = 0;
  for (const item of manifest.objects) {
    if (typeof item.key !== "string" || item.filename !== digest(item.key) || filenames.has(item.filename) || !/^[a-f0-9]{64}$/.test(item.sha256) || !Number.isSafeInteger(item.bytes) || item.bytes < 0) fail("UNSAFE_RESTORED_MANIFEST");
    filenames.add(item.filename);
    const path = join(directory, "objects", item.filename), info = await lstat(path);
    if (!info.isFile() || info.isSymbolicLink() || info.size !== item.bytes) fail("RESTORED_FILE_MISMATCH");
    const hash = createHash("sha256"); for await (const chunk of createReadStream(path)) hash.update(chunk);
    if (hash.digest("hex") !== item.sha256) fail("RESTORED_FILE_MISMATCH");
    bytes += item.bytes;
  }
  const actual = await readdir(join(directory, "objects"));
  if (actual.length !== filenames.size || actual.some(name => !filenames.has(name))) fail("UNEXPECTED_RESTORED_FILES");
  return { objects: filenames.size, bytes };
}
export function ownedChild(root, child) {
  const path = relative(root, child);
  if (!path || path.startsWith("..") || resolve(root, path) !== child) fail("UNSAFE_WORK_CLEANUP");
  return child;
}

export async function recoverFiles(directory, env, source, repositoryBucket) {
  const origin = endpoint(env.BACKUP_RESTORE_ENDPOINT, env.NODE_ENV === "test"), bucket = env.BACKUP_RESTORE_BUCKET;
  if (!bucket || bucket === source.bucket || bucket === repositoryBucket || env.BACKUP_RESTORE_FINGERPRINT !== digest(`${origin}/${bucket}`) || !env.BACKUP_RESTORE_ACCESS_KEY || !env.BACKUP_RESTORE_SECRET_KEY) fail("RESTORE_TARGET_IDENTITY_REQUIRED");
  const client = new S3Client({ endpoint: origin, region: env.BACKUP_RESTORE_REGION ?? "us-east-1", forcePathStyle: env.BACKUP_RESTORE_PATH_STYLE === "true", credentials: { accessKeyId: env.BACKUP_RESTORE_ACCESS_KEY, secretAccessKey: env.BACKUP_RESTORE_SECRET_KEY } });
  try {
    const acl = await client.send(new GetBucketAclCommand({ Bucket: bucket }));
    if (!acl.Grants?.length || acl.Grants.some(grant => grant.Grantee?.Type !== "CanonicalUser")) fail("RESTORE_TARGET_NOT_PRIVATE");
    try { await client.send(new GetBucketPolicyCommand({ Bucket: bucket })); fail("RESTORE_TARGET_POLICY_PRESENT"); }
    catch (error) { if (!["NoSuchBucketPolicy", "NoSuchPolicy"].includes(error.name)) { if (error instanceof BackupError) throw error; fail("RESTORE_TARGET_POLICY_UNVERIFIED"); } }
    const [objects, versions, uploads] = await Promise.all([
      client.send(new ListObjectsV2Command({ Bucket: bucket, MaxKeys: 1 })),
      client.send(new ListObjectVersionsCommand({ Bucket: bucket, MaxKeys: 1 })),
      client.send(new ListMultipartUploadsCommand({ Bucket: bucket, MaxUploads: 1 })),
    ]);
    if (objects.Contents?.length || versions.Versions?.length || versions.DeleteMarkers?.length || uploads.Uploads?.length || objects.IsTruncated || versions.IsTruncated || uploads.IsTruncated) fail("EMPTY_RESTORE_TARGET_REQUIRED");
    const manifest = JSON.parse(await readFile(join(directory, "manifest.json"), "utf8"));
    for (const item of manifest.objects) {
      if (item.key.split("/").some(segment => segment === "." || segment === "..")) fail("UNSAFE_RESTORE_KEY");
      await client.send(new PutObjectCommand({ Bucket: bucket, Key: item.key, Body: createReadStream(join(directory, "objects", item.filename)), ContentLength: item.bytes, ContentType: item.contentType, ContentEncoding: item.contentEncoding, ContentDisposition: item.contentDisposition, ACL: "private", IfNoneMatch: "*" }));
      const restored = await client.send(new GetObjectCommand({ Bucket: bucket, Key: item.key }));
      const hash = createHash("sha256"); for await (const chunk of restored.Body) hash.update(chunk);
      if (hash.digest("hex") !== item.sha256) fail("RESTORED_REMOTE_FILE_MISMATCH");
    }
    return { restoredObjects: manifest.objects.length, requiresDeletionLedgerReplay: true, trafficMayStart: false };
  } catch (error) { if (error instanceof BackupError) throw error; fail("QUARANTINED_RESTORE_FAILED"); }
  finally { client.destroy(); }
}
