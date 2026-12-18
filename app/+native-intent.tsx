import * as Application from 'expo-application';
import { parseIncomingVerseLink } from '@/lib/bible/deepLinks';

const DRAFTBIT_APPS_IDS = [
'com.draftbit.mobile',
'com.draftbit.livepreview',
];

const isInDraftbitApp = DRAFTBIT_APPS_IDS.some((id) => Application.applicationId === id);

export function redirectSystemPath({
path,
initial,
}: {
initial: boolean;
path: string;
}): string | null {
if (initial && isInDraftbitApp) {
  // Ignore launch deep links when previewing through draftbit preview apps
  // Prevents user app from intercepting launch url/path of the draftbit app
  return null;
}
const verse = parseIncomingVerseLink(path);
if (verse) {
  return `/reading?book=${verse.book}&chapter=${verse.chapter}&verse=${verse.verse}&verseEnd=${verse.verseEnd}`;
}
return path;
}
