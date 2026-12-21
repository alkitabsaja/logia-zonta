import { bundledStrongDictionaryRevision, bundledTskeRevision, remoteFileRevision, strongDictionaryUrl, tskeModuleUrl } from "./remoteCatalog";

declare function describe(name: string, run: () => void): void;
declare function it(name: string, run: () => void | Promise<void>): void;
declare const expect: (actual: unknown) => { toBe(expected: unknown): void };

describe("remote module revisions", () => {
  it("checks the Strong dictionary GitHub file revision", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => new Response(JSON.stringify({ sha: "new-revision" }), { status: 200 })) as typeof fetch;
    try {
      expect(await remoteFileRevision(strongDictionaryUrl)).toBe("new-revision");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("tracks the bundled revision baselines for both modules", () => {
    expect(bundledStrongDictionaryRevision).toBe("d1cabe0c1b2a2363a15fea3b1f95c7f6bd709983");
    expect(bundledTskeRevision).toBe("69f81e1844d45ee40d0434b4d84c92e4f1fe3c67");
    expect(tskeModuleUrl.endsWith("/sources/tske.cmt.mybible.zip")).toBe(true);
  });
});
