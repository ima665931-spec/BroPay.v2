import React from 'react';
import { Download, RefreshCw, Sparkles, X } from 'lucide-react';
import {
  PUBLIC_APK_DOWNLOAD_URL,
  formatApkSizeMb,
  type AppUpdateCheckResult,
} from '../utils/appUpdate';

interface AppUpdateBannerProps {
  updateInfo: AppUpdateCheckResult | null;
  dismissed: boolean;
  downloadProgress?: number | null;
  downloadStatusMessage?: string | null;
  onDismiss: () => void;
  onRefreshWeb: () => void;
  onDownloadApk: (url: string) => void;
}

export const AppUpdateBanner: React.FC<AppUpdateBannerProps> = ({
  updateInfo,
  dismissed,
  downloadProgress = null,
  downloadStatusMessage = null,
  onDismiss,
  onRefreshWeb,
  onDownloadApk,
}) => {
  if (!updateInfo) return null;

  // Web update prompt when a newer Vercel deployment is live
  if (!updateInfo.isNative && updateInfo.webUpdateAvailable && !dismissed) {
    return (
      <div
        role="status"
        data-testid="web-update-banner"
        className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#FFD600] text-[#0A0A0A] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-amber-900">
              New BroPay Web Update Available (v{updateInfo.remoteManifest?.version ?? 'Latest'})
            </p>
            <p className="text-xs text-neutral-700 mt-0.5">
              Refresh to load the latest features and live order improvements.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onRefreshWeb}
            data-testid="web-update-refresh-btn"
            className="min-h-[36px] px-3.5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Update Now</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss web update notice"
            className="min-h-[36px] min-w-[36px] rounded-xl bg-white border border-neutral-200 text-neutral-500 hover:text-neutral-950 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // Native Android APK update modal/banner when newer APK release exists
  if (updateInfo.isNative && updateInfo.apkUpdate.hasUpdate) {
    const { apkUpdate } = updateInfo;
    const sizeLabel = formatApkSizeMb(apkUpdate.sizeBytes);
    const downloadUrl = apkUpdate.downloadUrl || PUBLIC_APK_DOWNLOAD_URL;
    const isDownloading = typeof downloadProgress === 'number' && downloadProgress >= 0 && downloadProgress < 100;

    if (apkUpdate.forceUpdate) {
      return (
        <div
          className="fixed inset-0 z-50 bg-neutral-950/55 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="force-apk-update-title"
          data-testid="apk-force-update-modal"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-amber-300 shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#FFD600] text-[#0A0A0A] flex items-center justify-center shrink-0">
                <Download className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                  Required Android APK Update
                </p>
                <h2 id="force-apk-update-title" className="text-lg font-bold text-neutral-950">
                  BroPay v{apkUpdate.latestVersion} (Build #{apkUpdate.latestBuild})
                </h2>
              </div>
            </div>

            <p className="text-xs text-neutral-600 leading-relaxed">
              A critical update is ready. BroPay downloads the APK directly in-app and opens the Android installer automatically — your Google login and wallet balance stay safe.
            </p>

            {apkUpdate.releaseNotes && (
              <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 text-xs text-neutral-700 whitespace-pre-line max-h-32 overflow-y-auto">
                {apkUpdate.releaseNotes}
              </div>
            )}

            {typeof downloadProgress === 'number' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono font-bold text-amber-800">
                  <span>{downloadStatusMessage || 'Downloading update...'}</span>
                  <span>{Math.max(0, Math.min(100, downloadProgress))}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-neutral-200 overflow-hidden">
                  <div
                    className="h-full bg-[#FFD600] transition-all duration-200"
                    style={{ width: `${Math.max(4, Math.min(100, downloadProgress))}%` }}
                  />
                </div>
              </div>
            )}

            {downloadStatusMessage && typeof downloadProgress !== 'number' && (
              <p className="text-xs font-semibold text-amber-800">{downloadStatusMessage}</p>
            )}

            <button
              type="button"
              disabled={isDownloading}
              onClick={() => onDownloadApk(downloadUrl)}
              className="w-full min-h-[48px] px-5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:opacity-60 text-[#0A0A0A] font-extrabold text-sm inline-flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>
                {isDownloading
                  ? `Downloading ${downloadProgress}%...`
                  : `Update APK Now${sizeLabel ? ` (${sizeLabel})` : ''}`}
              </span>
            </button>
          </div>
        </div>
      );
    }

    if (dismissed) return null;

    return (
      <div
        role="status"
        data-testid="apk-update-banner"
        className="mb-4 p-4 rounded-2xl bg-amber-50 border border-amber-300 space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FFD600] text-[#0A0A0A] flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-amber-900">
                New BroPay APK Update Ready · v{apkUpdate.latestVersion} (Build #{apkUpdate.latestBuild})
                {sizeLabel ? ` · ${sizeLabel}` : ''}
              </p>
              <p className="text-xs text-neutral-700 mt-0.5">
                {downloadStatusMessage || 'Tap Update APK to download in-app and install over your current version.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isDownloading}
              onClick={() => onDownloadApk(downloadUrl)}
              data-testid="apk-update-download-btn"
              className="min-h-[38px] px-3.5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:opacity-60 text-[#0A0A0A] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloading ? `${downloadProgress}%` : 'Update APK'}</span>
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss APK update notice"
              className="min-h-[38px] min-w-[38px] rounded-xl bg-white border border-neutral-200 text-neutral-500 hover:text-neutral-950 flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {typeof downloadProgress === 'number' && (
          <div className="w-full h-1.5 rounded-full bg-amber-200/80 overflow-hidden">
            <div
              className="h-full bg-[#0A0A0A] transition-all duration-200"
              style={{ width: `${Math.max(4, Math.min(100, downloadProgress))}%` }}
            />
          </div>
        )}
      </div>
    );
  }

  return null;
};
