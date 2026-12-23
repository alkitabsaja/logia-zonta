import type { ReactNode } from "react";
import { View } from "react-native";

import { Text } from "@/components/ui/text";

type GameFeedbackProps = {
  tone: "success" | "error" | "reveal";
  title: string;
  children?: ReactNode;
};

const toneStyles = {
  success: { container: "border-success bg-success/10", title: "text-success" },
  error: { container: "border-destructive bg-destructive/10", title: "text-destructive" },
  reveal: { container: "border-warning bg-warning/10", title: "text-warning" },
} as const;

export function GameFeedback({ tone, title, children }: GameFeedbackProps) {
  return (
    <View accessibilityLiveRegion="polite" className={`gap-1 rounded-xl border-2 p-4 ${toneStyles[tone].container}`}>
      <Text className={`text-lg font-bold ${toneStyles[tone].title}`}>{title}</Text>
      {children ? <View className="gap-2">{children}</View> : null}
    </View>
  );
}
