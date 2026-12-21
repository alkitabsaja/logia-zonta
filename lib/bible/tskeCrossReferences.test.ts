import { crossReferenceTarget, type CrossReference } from "./tskeCrossReferences";

declare function describe(name: string, run: () => void): void;
declare function it(name: string, run: () => void): void;
declare const expect: (actual: unknown) => { toEqual(expected: unknown): void };

describe("TSKe cross-reference navigation", () => {
  it("keeps the referenced verse when opening its passage", () => {
    const reference: CrossReference = { book: 43, chapter: 3, verse: 16, label: "John 3:16" };
    expect(crossReferenceTarget(reference)).toEqual({ book: 43, chapter: 3, verse: 16 });
  });
});
