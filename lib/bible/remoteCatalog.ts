import { maxBibleBytes } from "./platform.types";
import type { PickedBible } from "./platform.types";

export type RemoteBible = { name: string; url: string };
export const strongDictionaryUrl = "https://raw.githubusercontent.com/dennyhalim/interlinear-bible/main/exported/id_strong.dct.mybible.zip";
export const tskeModuleUrl = "https://raw.githubusercontent.com/dennyhalim/interlinear-bible/main/sources/tske.cmt.mybible.zip";
export const bundledStrongDictionaryRevision = "d1cabe0c1b2a2363a15fea3b1f95c7f6bd709983";
export const bundledTskeRevision = "69f81e1844d45ee40d0434b4d84c92e4f1fe3c67";


function githubContentsApiUrl(rawUrl: string) {
  const parsed = new URL(rawUrl);
  if (parsed.hostname !== "raw.githubusercontent.com") return null;
  const [owner, repository, branch, ...pathParts] = parsed.pathname.split("/").filter(Boolean);
  if (!owner || !repository || !branch || !pathParts.length) return null;
  const path = pathParts.map(encodeURIComponent).join("/");
  return `https://api.github.com/repos/${owner}/${repository}/contents/${path}?ref=${encodeURIComponent(branch)}`;
}

async function githubFileRevision(url: string) {
  const apiUrl = githubContentsApiUrl(url);
  if (!apiUrl) return null;
  const response = await fetch(apiUrl, { headers: { Accept: "application/vnd.github+json" } });
  if (!response.ok) throw new Error("The Bible version could not be checked.");
  const metadata = (await response.json()) as { sha?: unknown };
  return typeof metadata.sha === "string" ? metadata.sha : null;
}

export async function remoteFileRevision(url: string) {
  return githubFileRevision(url);
}

export async function downloadRemoteModule(url: string) {
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error("The module could not be downloaded. Check your connection and try again.");
  }
  return readResponse(response);
}

function validUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function filenameFromUrl(value: string) {
  const filename = new URL(value).pathname.split("/").pop();
  return filename ? decodeURIComponent(filename) : "MySword Bible";
}

function parseJsonCatalog(value: unknown): RemoteBible[] {
  const items = Array.isArray(value)
    ? value
    : value && typeof value === "object"
      ? (value as { bibles?: unknown; items?: unknown }).bibles ??
        (value as { items?: unknown }).items
      : undefined;
  if (!Array.isArray(items)) return [];
  return items.flatMap((item): RemoteBible[] => {
    if (typeof item === "string" && validUrl(item)) {
      return [{ name: filenameFromUrl(item), url: item }];
    }
    if (!item || typeof item !== "object") return [];
    const entry = item as { name?: unknown; title?: unknown; url?: unknown; downloadUrl?: unknown };
    const url = validUrl(entry.url) ? entry.url : entry.downloadUrl;
    if (!validUrl(url)) return [];
    const label =
      typeof entry.name === "string"
        ? entry.name
        : typeof entry.title === "string"
          ? entry.title
          : filenameFromUrl(url);
    return [{ name: label.trim() || filenameFromUrl(url), url }];
  });
}

export function parseBibleCatalog(source: string): RemoteBible[] {
  try {
    const entries = parseJsonCatalog(JSON.parse(source) as unknown);
    if (entries.length) return entries.slice(0, 100);
  } catch {
    // Plain text catalogs are one URL per line, optionally prefixed with "name |".
  }
  return source
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"))
    .flatMap((line): RemoteBible[] => {
      const separator = line.indexOf("|");
      const name = separator >= 0 ? line.slice(0, separator).trim() : "";
      const url = (separator >= 0 ? line.slice(separator + 1) : line).trim();
      return validUrl(url) ? [{ name: name || filenameFromUrl(url), url }] : [];
    })
    .slice(0, 100);
}

async function readResponse(response: Response) {
  if (!response.ok) throw new Error("The server returned an error.");
  const declaredSize = Number(response.headers.get("content-length"));
  if (Number.isFinite(declaredSize) && declaredSize > maxBibleBytes) {
    throw new Error("Choose a Bible file smaller than 64 MB.");
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > maxBibleBytes) throw new Error("Choose a Bible file smaller than 64 MB.");
  return bytes;
}

export async function loadBibleCatalog(url: string) {
  if (!validUrl(url)) throw new Error("Enter a valid http or https catalog URL.");
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error("The list could not be reached. Check the URL and try again.");
  }
  if (!response.ok) throw new Error("The list could not be reached. Check the URL and try again.");
  const source = await response.text();
  const entries = parseBibleCatalog(source);
  if (!entries.length) {
    throw new Error("No Bible links were found. Use one URL per line or a JSON list.");
  }
  return entries;
}

export async function downloadRemoteBible(bible: RemoteBible): Promise<PickedBible> {
  let response: Response;
  try {
    response = await fetch(bible.url);
  } catch {
    throw new Error("The Bible file could not be downloaded. The host may block browser access.");
  }
  const bytes = await readResponse(response);
  let remoteRevision: string | undefined;
  try {
    remoteRevision = (await githubFileRevision(bible.url)) ?? undefined;
  } catch {
    // Some GitHub API requests can be rate limited; retain Last-Modified when available.
  }
  return {
    name: filenameFromUrl(bible.url),
    bytes,
    sourceUrl: bible.url,
    remoteLastModified: response.headers.get("last-modified") ?? undefined,
    remoteRevision,
  };
}

export async function isRemoteBibleNewer(
  url: string,
  savedLastModified?: string,
  savedRevision?: string,
) {
  const currentRevision = await githubFileRevision(url);
  if (currentRevision && savedRevision) return currentRevision !== savedRevision;
  if (!savedLastModified) return null;
  const response = await fetch(url, { method: "HEAD" });
  if (!response.ok) throw new Error("The Bible server could not be checked.");
  const currentLastModified = response.headers.get("last-modified");
  if (!currentLastModified) return null;
  const savedDate = Date.parse(savedLastModified);
  const currentDate = Date.parse(currentLastModified);
  if (!Number.isFinite(savedDate) || !Number.isFinite(currentDate)) return null;
  return currentDate > savedDate;
}
