import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';

export interface ApkDownloadProgressEvent {
  percent: number;
  downloadedBytes: number;
  totalBytes: number;
  state: 'starting' | 'downloading' | 'ready' | 'error';
}

export interface ApkInstallResult {
  started: boolean;
  needsPermission?: boolean;
  filePath?: string;
}

interface ApkUpdaterNativePlugin {
  canInstallPackages(): Promise<{ canInstall: boolean }>;
  hasPendingApk(): Promise<{ ready: boolean; canInstall: boolean; fileSize: number }>;
  openUnknownSourcesSettings(): Promise<void>;
  openExternalDownloadUrl(options: { url: string }): Promise<{ opened: boolean }>;
  installDownloadedApk(): Promise<ApkInstallResult>;
  downloadAndInstall(options: { url: string }): Promise<ApkInstallResult>;
  addListener(
    eventName: 'apkDownloadProgress',
    listenerFunc: (event: ApkDownloadProgressEvent) => void
  ): Promise<PluginListenerHandle>;
}

const ApkUpdater = registerPlugin<ApkUpdaterNativePlugin>('ApkUpdater');

export async function downloadAndInstallApkNative(
  url: string,
  onProgress?: (event: ApkDownloadProgressEvent) => void
): Promise<ApkInstallResult> {
  if (!Capacitor.isNativePlatform()) {
    return { started: false };
  }

  let listener: PluginListenerHandle | null = null;
  if (onProgress) {
    try {
      listener = await ApkUpdater.addListener('apkDownloadProgress', onProgress);
    } catch {
      listener = null;
    }
  }

  try {
    return await ApkUpdater.downloadAndInstall({ url });
  } finally {
    if (listener) {
      await listener.remove().catch(() => {});
    }
  }
}

export async function getPendingApkStatusNative(): Promise<{
  ready: boolean;
  canInstall: boolean;
  fileSize: number;
}> {
  if (!Capacitor.isNativePlatform()) {
    return { ready: false, canInstall: false, fileSize: 0 };
  }
  try {
    return await ApkUpdater.hasPendingApk();
  } catch {
    return { ready: false, canInstall: false, fileSize: 0 };
  }
}

export async function openExternalApkDownloadNative(url: string): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    return false;
  }
  try {
    const res = await ApkUpdater.openExternalDownloadUrl({ url });
    return Boolean(res?.opened);
  } catch {
    return false;
  }
}

export async function retryInstallDownloadedApkNative(): Promise<ApkInstallResult> {
  if (!Capacitor.isNativePlatform()) {
    return { started: false };
  }
  return ApkUpdater.installDownloadedApk();
}
