import { Linking, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as FileSystem from 'expo-file-system';
import * as IntentLauncher from 'expo-intent-launcher';

export interface AppUpdateInfo {
  version: string;
  versionCode: number;
  apkUrl: string;
}

const VERSION_MANIFEST_URL =
  'https://github.com/jbelborja/shopping-list/releases/download/latest-build/version.json';
const FALLBACK_APK_URL =
  'https://github.com/jbelborja/shopping-list/releases/download/latest-build/shopping-list.apk';
const CHECK_TIMEOUT_MS = 5000;
const FLAG_GRANT_READ_URI_PERMISSION = 1;

function compareSemver(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function isRemoteNewer(remote: AppUpdateInfo): boolean {
  const localVersionCode = Number(Constants.expoConfig?.android?.versionCode || 0);
  const remoteVersionCode = Number(remote.versionCode || 0);

  if (remoteVersionCode > 0 && localVersionCode > 0) {
    return remoteVersionCode > localVersionCode;
  }

  const localVersion = Constants.expoConfig?.version || '0.0.0';
  return compareSemver(remote.version || '0.0.0', localVersion) > 0;
}

/**
 * Checks the latest-build GitHub Release manifest on Android.
 * Fails open (returns null) when offline, timed out, or on non-Android platforms.
 */
export async function checkForAndroidUpdate(): Promise<AppUpdateInfo | null> {
  if (Platform.OS !== 'android') return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);

  try {
    const response = await fetch(VERSION_MANIFEST_URL, {
      signal: controller.signal,
      headers: { 'Cache-Control': 'no-cache' },
    });

    if (!response.ok) return null;

    const data = (await response.json()) as Partial<AppUpdateInfo>;
    if (!data || typeof data.version !== 'string') return null;

    const info: AppUpdateInfo = {
      version: data.version,
      versionCode: Number(data.versionCode || 0),
      apkUrl: typeof data.apkUrl === 'string' && data.apkUrl ? data.apkUrl : FALLBACK_APK_URL,
    };

    return isRemoteNewer(info) ? info : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Downloads the APK to app cache and launches the Android package installer.
 */
export async function downloadAndInstallUpdate(
  apkUrl: string,
  onProgress?: (progress: number) => void
): Promise<void> {
  if (!FileSystem.cacheDirectory) {
    throw new Error('Cache directory unavailable');
  }

  const localUri = `${FileSystem.cacheDirectory}shopping-list-update.apk`;
  const downloadResumable = FileSystem.createDownloadResumable(
    apkUrl || FALLBACK_APK_URL,
    localUri,
    {},
    ({ totalBytesWritten, totalBytesExpectedToWrite }) => {
      if (onProgress && totalBytesExpectedToWrite > 0) {
        onProgress(Math.min(1, totalBytesWritten / totalBytesExpectedToWrite));
      }
    }
  );

  const result = await downloadResumable.downloadAsync();
  if (!result?.uri) {
    throw new Error('Download failed');
  }

  const contentUri = await FileSystem.getContentUriAsync(result.uri);
  await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
    data: contentUri,
    flags: FLAG_GRANT_READ_URI_PERMISSION,
    type: 'application/vnd.android.package-archive',
  });
}

export async function openApkInBrowser(apkUrl?: string): Promise<void> {
  await Linking.openURL(apkUrl || FALLBACK_APK_URL);
}
