import { Link } from "expo-router";
import { ScrollView, View } from "react-native";

import { Text } from "@/components/ui/text";

const sections = [
  {
    title: "Information we collect",
    body: "Quiet Verse Mobile does not require an account and does not send your reading history, bookmarks, imported Bible files, or memorization progress to us. We do not operate an app backend. These items are stored on your device or, on the web, in your browser’s local storage.",
  },
  {
    title: "Network connections",
    body: "The app may connect to a Bible catalog address configured for the build when you open the Bible library. If you choose an online Bible, the app downloads that file directly to your device. The Memorize screen checks a public schedule index and may download a schedule you select. Those services may receive ordinary connection information, such as your IP address, under their own privacy policies. The bundled Bible and study resources work offline.",
  },
  {
    title: "Sharing and device permissions",
    body: "When you choose to share or copy a verse, the app passes the text and its link to the sharing or clipboard feature provided by your device or browser. The receiving app then handles it under its own policies. The app does not need an account, contacts, camera, or location access.",
  },
  {
    title: "Children and data retention",
    body: "The app does not knowingly collect personal information from children or other users. Locally saved information remains on your device until you remove it, clear the app or browser data, or uninstall the app. Removing the app may remove locally stored Bible files and progress.",
  },
  {
    title: "Third-party content and changes",
    body: "Optional Bible catalogs and memorization schedules are hosted by their respective providers. Their sites and services have their own privacy practices. We may update this policy if the app’s data practices change; the current version will remain available at this page.",
  },
  {
    title: "Contact",
    body: "For privacy questions about Quiet Verse Mobile, contact the app developer through the contact details provided with the app’s Google Play listing.",
  },
];

export default function PrivacyPolicy() {
  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pb-12 pt-10 web:mx-auto web:w-full web:max-w-3xl web:px-10">
      <View className="mb-8">
        <Text className="mb-3 text-xs font-semibold uppercase tracking-[3px] text-primary">Quiet Verse Mobile</Text>
        <Text accessibilityRole="header" className="text-h1 leading-tight text-foreground">Privacy policy</Text>
        <Text className="mt-3 text-base leading-7 text-muted-foreground">A plain-language summary of how the app handles information.</Text>
      </View>
      <View className="mb-6 rounded-2xl border border-border bg-card p-5">
        <Text className="text-base leading-7 text-card-foreground">Quiet Verse Mobile is designed to work without an account. Your personal reading activity stays on your device.</Text>
      </View>
      {sections.map((section) => (
        <View key={section.title} className="mb-7">
          <Text accessibilityRole="header" className="mb-2 text-h2 text-foreground">{section.title}</Text>
          <Text className="text-base leading-7 text-muted-foreground">{section.body}</Text>
        </View>
      ))}
      <View className="mt-2 flex-row flex-wrap gap-x-5 gap-y-3">
        <Link href="/terms-of-service" className="text-base font-semibold text-primary">Terms of Service</Link>
        <Link href="/reading" className="text-base font-semibold text-primary">Return to the Bible reader</Link>
      </View>
    </ScrollView>
  );
}
