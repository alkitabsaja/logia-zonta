export function getAppVersionLabel(
  nativeApplicationVersion: string | null | undefined,
  configuredVersion: string | null | undefined,
): string {
  return nativeApplicationVersion ?? configuredVersion ?? "Unknown";
}
