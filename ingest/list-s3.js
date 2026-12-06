"use strict";

/**
 * Paginates unsigned S3 ListObjectsV2 for metadata/json/ and metadata/parquet/.
 * Prints summary JSON and optionally saves per-year counts.
 */
const BUCKET_URL = "https://indian-supreme-court-judgments.s3.ap-south-1.amazonaws.com";

function extractTag(xml, tag) {
  const m = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(xml);
  return m ? m[1] : null;
}

function decodeXmlEntities(s) {
  return s
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", "\"")
    .replaceAll("&apos;", "'");
}

async function listPrefix(prefix) {
  let token = null;
  let pages = 0;
  let totalKeys = 0;
  let totalBytes = 0;
  const byYear = {};

  do {
    const params = new URLSearchParams({ "list-type": "2", prefix, "max-keys": "1000" });
    if (token) params.set("continuation-token", token);
    const res = await fetch(`${BUCKET_URL}/?${params.toString()}`);
    if (!res.ok) throw new Error(`S3 ListObjectsV2 failed (${res.status}) for ${prefix}`);
    const xml = await res.text();
    pages += 1;

    const contents = xml.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g);
    for (const match of contents) {
      const block = match[1];
      const key = decodeXmlEntities(extractTag(block, "Key") || "");
      const size = Number(extractTag(block, "Size") || 0);
      totalKeys += 1;
      totalBytes += size;
      const ym = /year=(\d{4})/.exec(key);
      const yr = ym ? ym[1] : "other";
      if (!byYear[yr]) byYear[yr] = { count: 0, bytes: 0 };
      byYear[yr].count += 1;
      byYear[yr].bytes += size;
    }

    const truncated = extractTag(xml, "IsTruncated") === "true";
    token = truncated ? decodeXmlEntities(extractTag(xml, "NextContinuationToken") || "") : null;
  } while (token);

  return { prefix, pages, totalKeys, totalBytes, byYear };
}

if (require.main === module) {
  (async () => {
    const jsonStats = await listPrefix("metadata/json/");
    const parquetStats = await listPrefix("metadata/parquet/");
    console.log(JSON.stringify({ jsonStats, parquetStats }, null, 2));
  })().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

module.exports = { listPrefix };
