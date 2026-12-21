import { Asset } from "expo-asset";
import { unzipSync } from "fflate";
import * as DocumentPicker from "expo-document-picker";
import initSqlJs from "sql.js/dist/sql-wasm-browser.js";

import {
  maxBibleBytes,
  type BibleDatabase,
  type PickedBible,
  type QueryParameter,
} from "./platform.types";

const preferencesKey = "quiet-verse-reader";
let sqlite: ReturnType<typeof initSqlJs> | undefined;

export async function bundleBytes(): Promise<Uint8Array> {
  const asset = Asset.fromModule(require("../../assets/bibles/ksl-nt.bbl.mybible.zip"));
  const response = await fetch(asset.uri);
  if (!response.ok) throw new Error("The bundled KSL New Testament could not be opened.");
  return new Uint8Array(await response.arrayBuffer());
}

export async function crossReferenceBundleBytes(): Promise<Uint8Array> {
  const asset = Asset.fromModule(require("../../assets/bibles/tske-nt.cmt.mybible.zip"));
  const response = await fetch(asset.uri);
  if (!response.ok) throw new Error("The bundled TSKe cross-references could not be opened.");
  const archive = unzipSync(new Uint8Array(await response.arrayBuffer()));
  const database = Object.values(archive)[0];
  if (!database) throw new Error("The bundled TSKe cross-references could not be unpacked.");
  return database;
}

export function downloadCrossReferenceCopy() {
  const asset = Asset.fromModule(require("../../assets/bibles/tske-nt.cmt.mybible.zip"));
  const anchor = globalThis.document.createElement("a");
  anchor.href = asset.uri;
  anchor.download = "tske-nt.cmt.mybible.zip";
  anchor.rel = "noopener";
  globalThis.document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export function dictionaryBundleUrl(): string {
  return Asset.fromModule(require("../../assets/dictionaries/id-strong.dct.mybible.zip")).uri;
}

export function downloadDictionaryCopy() {
  const anchor = globalThis.document.createElement("a");
  anchor.href = dictionaryBundleUrl();
  anchor.download = "id_strong.dct.mybible.zip";
  anchor.rel = "noopener";
  globalThis.document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export async function dictionaryBundleBytes(): Promise<Uint8Array> {
  const response = await fetch(dictionaryBundleUrl());
  if (!response.ok) throw new Error("The bundled Indonesian Strong’s dictionary could not be opened.");
  return new Uint8Array(await response.arrayBuffer());
}

export async function openDatabase(bytes: Uint8Array): Promise<BibleDatabase> {
  sqlite ??= initSqlJs({
    locateFile: () => Asset.fromModule(require("sql.js/dist/sql-wasm-browser.wasm")).uri,
  }).catch((error: unknown) => {
    sqlite = undefined;
    throw error;
  });
  const SQL = await sqlite;
  const db = new SQL.Database(bytes);
  try {
    db.run("PRAGMA query_only = ON; PRAGMA trusted_schema = OFF;");
  } catch (error) {
    db.close();
    throw error;
  }
  return {
    async all<T>(query: string, params: readonly QueryParameter[] = []) {
      const statement = db.prepare(query);
      try {
        statement.bind([...params]);
        const rows: T[] = [];
        while (statement.step()) rows.push(statement.getAsObject() as T);
        return rows;
      } finally {
        statement.free();
      }
    },
    async close() {
      db.close();
    },
  };
}

export async function pickBible(): Promise<PickedBible | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: "*/*", base64: false });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset?.file) throw new Error("The selected file could not be read.");
  try {
    if (asset.file.size > maxBibleBytes) throw new Error("Choose a Bible file smaller than 64 MB.");
    return { name: asset.name, bytes: new Uint8Array(await asset.file.arrayBuffer()) };
  } finally {
    globalThis.URL.revokeObjectURL(asset.uri);
  }
}

async function withBibleStore<T>(
  mode: IDBTransactionMode,
  execute: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = globalThis.indexedDB.open("quiet-verse-bibles", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("bibles");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction("bibles", mode);
      const request = execute(transaction.objectStore("bibles"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? request.error);
    });
  } finally {
    database.close();
  }
}

export async function readBible(id: string): Promise<Uint8Array> {
  const bytes: unknown = await withBibleStore("readonly", (store) => store.get(id));
  if (!(bytes instanceof Uint8Array)) throw new Error("This Bible file is unavailable.");
  return bytes;
}

export async function saveBible(id: string, bytes: Uint8Array) {
  await withBibleStore("readwrite", (store) => store.put(bytes, id));
}

export async function removeBible(id: string) {
  await withBibleStore("readwrite", (store) => store.delete(id));
}

export async function readPreferences() {
  return globalThis.localStorage.getItem(preferencesKey);
}

export async function savePreferences(value: string) {
  globalThis.localStorage.setItem(preferencesKey, value);
}

export async function readModuleRevision(id: string) {
  return globalThis.localStorage.getItem("quiet-verse-module-revision:" + id);
}

export async function saveModuleRevision(id: string, revision: string) {
  globalThis.localStorage.setItem("quiet-verse-module-revision:" + id, revision);
}

export async function copyText(text: string) {
  try {
    await globalThis.navigator.clipboard.writeText(text);
    return;
  } catch {
    // The embedded preview may limit the Clipboard API even after a button press.
  }

  const document = globalThis.document;
  const previous = document.activeElement;
  const input = document.createElement("textarea");
  input.value = text;
  input.readOnly = true;
  input.style.position = "absolute";
  input.style.opacity = "0";
  document.body.appendChild(input);
  try {
    input.select();
    if (!document.execCommand("copy")) throw new Error("Clipboard is unavailable.");
  } finally {
    input.remove();
    if (previous instanceof globalThis.HTMLElement) previous.focus();
  }
}

export async function shareText(text: string): Promise<"shared" | "copied" | "dismissed"> {
  const browser = globalThis.navigator;
  if (browser.share && (!browser.canShare || browser.canShare({ text }))) {
    try {
      await browser.share({ text });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "dismissed";
    }
  }
  await copyText(text);
  return "copied";
}
