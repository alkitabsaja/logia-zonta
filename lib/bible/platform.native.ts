import { Asset } from "expo-asset";
import * as Clipboard from "expo-clipboard";
import * as DocumentPicker from "expo-document-picker";
import { unzipSync } from "fflate";
import { Directory, File, Paths } from "expo-file-system";
import { deserializeDatabaseAsync } from "expo-sqlite";
import { Linking, Share } from "react-native";

import { maxBibleBytes, type BibleDatabase, type PickedBible } from "./platform.types";

function directory() {
  return new Directory(Paths.document, "quiet-verse");
}

export async function bundleBytes(): Promise<Uint8Array> {
  const asset = await Asset.fromModule(
    require("../../assets/bibles/ksl-nt.bbl.mybible.zip"),
  ).downloadAsync();
  if (!asset.localUri) throw new Error("The bundled KSL New Testament could not be opened.");
  return new File(asset.localUri).bytes();
}

export async function crossReferenceBundleBytes(): Promise<Uint8Array> {
  const asset = await Asset.fromModule(
    require("../../assets/bibles/tske-nt.cmt.mybible.zip"),
  ).downloadAsync();
  if (!asset.localUri) throw new Error("The bundled TSKe cross-references could not be opened.");
  const archive = unzipSync(await new File(asset.localUri).bytes());
  const database = Object.values(archive)[0];
  if (!database) throw new Error("The bundled TSKe cross-references could not be unpacked.");
  return database;
}

export async function dictionaryBundleBytes(): Promise<Uint8Array> {
  const asset = await Asset.fromModule(
    require("../../assets/dictionaries/id-strong.dct.mybible.zip"),
  ).downloadAsync();
  if (!asset.localUri) throw new Error("The bundled Indonesian Strong’s dictionary could not be opened.");
  return new File(asset.localUri).bytes();
}

export function dictionaryBundleUrl(): string {
  return Asset.fromModule(require("../../assets/dictionaries/id-strong.dct.mybible.zip")).uri;
}

export async function downloadDictionaryCopy() {
  await Linking.openURL(dictionaryBundleUrl());
}

export async function downloadCrossReferenceCopy() {
  const uri = Asset.fromModule(require("../../assets/bibles/tske-nt.cmt.mybible.zip")).uri;
  await Linking.openURL(uri);
}

export async function openDatabase(bytes: Uint8Array): Promise<BibleDatabase> {
  const db = await deserializeDatabaseAsync(bytes, { useNewConnection: true });
  try {
    await db.execAsync("PRAGMA query_only = ON; PRAGMA trusted_schema = OFF;");
  } catch (error) {
    await db.closeAsync();
    throw error;
  }
  return {
    all: (query, params = []) => db.getAllAsync(query, [...params]),
    close: () => db.closeAsync(),
  };
}

export async function pickBible(): Promise<PickedBible | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: "*/*",
    copyToCacheDirectory: true,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) throw new Error("The selected file could not be read.");
  const file = new File(asset.uri);
  try {
    if ((asset.size ?? file.size) > maxBibleBytes) {
      throw new Error("Choose a Bible file smaller than 64 MB.");
    }
    return { name: asset.name, bytes: await file.bytes() };
  } finally {
    if (file.exists) file.delete();
  }
}

export async function readBible(id: string): Promise<Uint8Array> {
  return new File(directory(), id + ".sqlite").bytes();
}

export async function saveBible(id: string, bytes: Uint8Array) {
  directory().create({ idempotent: true, intermediates: true });
  const file = new File(directory(), id + ".sqlite");
  if (file.exists) file.delete();
  file.create();
  try {
    file.write(bytes);
  } catch (error) {
    if (file.exists) file.delete();
    throw error;
  }
}

export async function removeBible(id: string) {
  const file = new File(directory(), id + ".sqlite");
  if (file.exists) file.delete();
}

export async function readPreferences(): Promise<string | null> {
  const file = new File(directory(), "reader.json");
  return file.exists ? file.text() : null;
}

export async function savePreferences(value: string) {
  directory().create({ idempotent: true, intermediates: true });
  const file = new File(directory(), "reader.json");
  if (!file.exists) file.create();
  file.write(value);
}

export async function readModuleRevision(id: string) {
  const file = new File(directory(), id + ".revision");
  return file.exists ? file.text() : null;
}

export async function saveModuleRevision(id: string, revision: string) {
  directory().create({ idempotent: true, intermediates: true });
  const file = new File(directory(), id + ".revision");
  if (!file.exists) file.create();
  file.write(revision);
}

export async function copyText(text: string) {
  if (!(await Clipboard.setStringAsync(text))) throw new Error("Clipboard is unavailable.");
}

export async function shareText(text: string): Promise<"shared" | "copied" | "dismissed"> {
  const result = await Share.share({ message: text });
  return result.action === Share.dismissedAction ? "dismissed" : "shared";
}
