import { Link } from "expo-router";
import { ScrollView, View } from "react-native";

import { Text } from "@/components/ui/text";

const sections = [
  {
    title: "Using the app",
    body: "You may use Quiet Verse Mobile for personal, lawful Bible reading and study. You are responsible for how you use the app and for ensuring that any files you import or share are lawful for you to use.",
  },
  {
    title: "Bible files and other content",
    body: "The app includes bundled Bible and study resources and can open compatible files that you choose to import. Imported files remain under their applicable licenses and are your responsibility. Online catalogs, schedules, and linked resources are provided by third parties; their content, availability, and terms are controlled by those providers.",
  },
  {
    title: "Your saved information",
    body: "The app does not require an account. Reading preferences, bookmarks, imported files, and progress are saved locally on your device or browser. You are responsible for keeping your own backups. Clearing app or browser data or uninstalling the app may remove this information.",
  },
  {
    title: "Availability and updates",
    body: "We may update, change, or discontinue parts of the app to maintain or improve it. Online catalogs and third-party resources may be unavailable or change without notice. We do not promise uninterrupted access or that every imported file will be compatible.",
  },
  {
    title: "Disclaimer and liability",
    body: "The app is provided as available, without a guarantee that it will always be error-free or fit every purpose. To the extent permitted by applicable law, the developer is not responsible for indirect or consequential loss arising from use of the app, loss of locally stored data, or third-party services. Nothing in these terms limits rights that cannot legally be limited.",
  },
  {
    title: "Changes and contact",
    body: "These terms may be updated as the app changes; the current version will be available on this page. For questions about these terms, contact the app developer through the contact details provided with the app’s Google Play listing.",
  },
];

export default function TermsOfService() {
  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pb-12 pt-10 web:mx-auto web:w-full web:max-w-3xl web:px-10">
      <View className="mb-8">
        <Text className="mb-3 text-xs font-semibold uppercase tracking-[3px] text-primary">Quiet Verse Mobile</Text>
        <Text accessibilityRole="header" className="text-h1 leading-tight text-foreground">Terms of Service</Text>
        <Text className="mt-3 text-base leading-7 text-muted-foreground">A few clear expectations for using the app.</Text>
      </View>
      <View className="mb-6 rounded-2xl border border-border bg-card p-5">
        <Text className="text-base leading-7 text-card-foreground">By using Quiet Verse Mobile, you agree to use it lawfully and respect the terms that apply to content you import or access.</Text>
      </View>
      {sections.map((section) => (
        <View key={section.title} className="mb-7">
          <Text accessibilityRole="header" className="mb-2 text-h2 text-foreground">{section.title}</Text>
          <Text className="text-base leading-7 text-muted-foreground">{section.body}</Text>
        </View>
      ))}
      <View className="mt-2 flex-row flex-wrap gap-x-5 gap-y-3">
        <Link href="/privacy-policy" className="text-base font-semibold text-primary">Privacy policy</Link>
        <Link href="/reading" className="text-base font-semibold text-primary">Return to the Bible reader</Link>
      </View>
    </ScrollView>
  );
}
