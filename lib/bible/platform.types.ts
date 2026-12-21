export type QueryParameter = number | string;

export interface BibleDatabase {
  all<T>(query: string, params?: readonly QueryParameter[]): Promise<T[]>;
  close(): Promise<void>;
}

export interface PickedBible {
  name: string;
  bytes: Uint8Array;
  sourceUrl?: string;
  remoteLastModified?: string;
  remoteRevision?: string;
}

export interface ModuleRevisionStorage {
  readModuleRevision(id: string): Promise<string | null>;
  saveModuleRevision(id: string, revision: string): Promise<void>;
}

export type CrossReferencePassage = { book: number; chapter: number; verse: number };
export type CrossReference = CrossReferencePassage & { label: string };

export const maxBibleBytes = 64 * 1024 * 1024;
