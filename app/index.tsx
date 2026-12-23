import { Redirect } from "expo-router";
import { Platform } from "react-native";

import { parseIncomingVerseLink, readerHrefForVerse } from "@/lib/bible/deepLinks";

export default function Index() {
  if (Platform.OS === "web" && "location" in globalThis) {
    const hash = (globalThis as { location?: { hash?: string } }).location?.hash ?? "";
    const verse = parseIncomingVerseLink(hash);
    if (verse) {
      return <Redirect href={readerHrefForVerse(verse)} />;
    }
  }
  return <Redirect href="/reading" />;
}
