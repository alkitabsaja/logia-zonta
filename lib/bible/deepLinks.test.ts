import { makeVerseDeepLink, parseIncomingVerseLink, parseVerseDeepLink, readerHrefForVerse, readerRouteFromIncomingLink } from "./deepLinks";

declare function describe(name: string, run: () => void): void;
declare function it(name: string, run: () => void): void;
declare const expect: (actual: unknown) => {
  toBe(expected: unknown): void;
  toEqual(expected: unknown): void;
  toMatch(expected: RegExp): void;
  toBeNull(): void;
};

describe("Bible verse deep links", () => {
  it("creates a link for a selected verse", () => {
    expect(makeVerseDeepLink({ book: 43, chapter: 3, verse: 16, verseEnd: 16 })).toBe(
      "https://kitabsuci.alkitabiah.org/#JHN.3.16",
    );
  });

  it("parses a link with a verse range", () => {
    expect(parseIncomingVerseLink("https://kitabsuci.alkitabiah.org/#JHN.3.16-18")).toEqual({
      book: 43,
      chapter: 3,
      verse: 16,
      verseEnd: 18,
    });
  });

  it("parses an OSIS reference and rejects invalid references", () => {
    expect(parseVerseDeepLink("ROM.8.1")).toEqual({ book: 45, chapter: 8, verse: 1, verseEnd: 1 });
    expect(parseVerseDeepLink("UNKNOWN.1.1")).toBeNull();
    expect(parseVerseDeepLink("JHN.3.16-15")).toBeNull();
  });

  it("routes incoming app links to the reader with the selected verse", () => {
    expect(readerRouteFromIncomingLink("https://kitabsuci.alkitabiah.org/#JHN.3.16")).toMatch(
      /^\/reading\?book=43&chapter=3&verse=16&verseEnd=16&request=/,
    );
  });

  it("routes in-app verse links to the reader with the selected range", () => {
    const href = readerHrefForVerse({ book: 43, chapter: 3, verse: 16, verseEnd: 18 });
    expect(href).toEqual({
      pathname: "/reading",
      params: { book: "43", chapter: "3", verse: "16", verseEnd: "18", request: href.params.request },
    });
    expect(href.params.request).toMatch(/^[a-z0-9]+-[a-z0-9]+$/);
  });
});
