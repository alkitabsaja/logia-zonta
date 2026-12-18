import { Redirect } from "expo-router";
import { Platform } from "react-native";

import { parseIncomingVerseLink } from "@/lib/bible/deepLinks";

export default function Index() {
  if (Platform.OS === "web" && "location" in globalThis) {
    const hash = (globalThis as { location?: { hash?: string } }).location?.hash ?? "";
    const verse = parseIncomingVerseLink(hash);
    if (verse) {
      return (
        <Redirect
          href={`/reading?book=${verse.book}&chapter=${verse.chapter}&verse=${verse.verse}&verseEnd=${verse.verseEnd}`}
        />
      );
    }
  }
  return <Redirect href="/reading" />;
}
