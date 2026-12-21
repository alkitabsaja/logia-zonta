import { Redirect } from "expo-router";
import { Platform } from "react-native";

import { parseIncomingVerseLink } from "@/lib/bible/deepLinks";

export default function Index() {
  if (Platform.OS === "web" && "location" in globalThis) {
    const hash = (globalThis as { location?: { hash?: string } }).location?.hash ?? "";
    const verse = parseIncomingVerseLink(hash);
    if (verse) {
      return <Redirect href={{
        pathname: "/reading",
        params: {
          book: String(verse.book),
          chapter: String(verse.chapter),
          verse: String(verse.verse),
          verseEnd: String(verse.verseEnd),
        },
      }} />;
    }
  }
  return <Redirect href="/reading" />;
}
