export const PUBLIC_WEB_APP_URL = 'https://bro-pay-v2-lilac.vercel.app';
export const PUBLIC_APK_DOWNLOAD_URL =
  'https://github.com/ima665931-spec/BroPay.v2/releases/latest/download/BroPay-Android.apk';
export const GITHUB_RELEASES_PAGE_URL =
  'https://github.com/ima665931-spec/BroPay.v2/releases/latest';
export const GITHUB_LATEST_RELEASE_API =
  'https://api.github.com/repos/ima665931-spec/BroPay.v2/releases/tags/latest';
export const VERSION_MANIFEST_PATH = '/version.json';

const GITHUB_RELEASE_CACHE_KEY = 'bropay_github_release_cache_v1';
const GITHUB_RELEASE_CACHE_TTL_MS = 10 * 60 * 1000;

export interface RemoteVersionManifest {
  version: string;
  webBuildId: string;
  builtAt?: string;
  apkVersion?: string;
  minApkBuild?: number;
  apkDownloadUrl?: string;
  releaseNotes?: string;
}

export interface GithubReleaseBuildInfo {
  buildNumber: number;
  version: string;
  downloadUrl: string;
  sizeBytes: number | null;
  publishedAt: string | null;
  releaseNotes: string;
}

export interface ApkUpdateStatus {
  hasUpdate: boolean;
  forceUpdate: boolean;
  installedBuild: number;
  installedVersion: string;
  latestBuild: number;
  latestVersion: string;
  downloadUrl: string;
  sizeBytes: number | null;
  publishedAt: string | null;
  releaseNotes: string;
}

export interface AppUpdateCheckResult {
  checkedAt: number;
  isNative: boolean;
  installedBuild: number;
  installedVersion: string;
  localWebBuildId: string;
  webUpdateAvailable: boolean;
  remoteManifest: RemoteVersionManifest | null;
  githubRelease: GithubReleaseBuildInfo | null;
  apkUpdate: ApkUpdateStatus;
}

export function getCurrentWebVersion(): string {
  try {
    if (typeof __BROPAY_APP_VERSION__ !== 'undefined' && __BROPAY_APP_VERSION__) {
      return __BROPAY_APP_VERSION__;
    }
  } catch {
    // Fallback when executed outside Vite (e.g. Node unit tests)
  }
  return '1.0.1';
}

export function getCurrentWebBuildId(): string {
  try {
    if (typeof __BROPAY_WEB_BUILD_ID__ !== 'undefined' && __BROPAY_WEB_BUILD_ID__) {
      return __BROPAY_WEB_BUILD_ID__;
    }
  } catch {
    // Fallback when executed outside Vite (e.g. Node unit tests)
  }
  return 'dev';
}

export function compareSemver(a: string, b: string): number {
  const cleanA = a.replace(/^v/i, '').split(/[-+]/)[0];
  const cleanB = b.replace(/^v/i, '').split(/[-+]/)[0];
  const partsA = cleanA.split('.').map((n) => parseInt(n, 10) || 0);
  const partsB = cleanB.split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(partsA.length, partsB.length, 3);
  for (let i = 0; i < len; i += 1) {
    const va = partsA[i] ?? 0;
    const vb = partsB[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

export function parseGithubReleaseBuildInfo(
  releaseJson: unknown
): GithubReleaseBuildInfo | null {
  if (!releaseJson || typeof releaseJson !== 'object') {
    return null;
  }
  const obj = releaseJson as Record<string, unknown>;
  const name = typeof obj.name === 'string' ? obj.name : '';
  const body = typeof obj.body === 'string' ? obj.body : '';
  const combinedText = `${name}\n${body}`;

  const buildMatch = combinedText.match(/Build\s*#(\d+)/i);
  const buildNumber = buildMatch ? parseInt(buildMatch[1], 10) : 0;

  const versionMatch = combinedText.match(/v(\d+\.\d+\.\d+)/i);
  const version = versionMatch ? versionMatch[1] : '1.0.1';

  let downloadUrl = PUBLIC_APK_DOWNLOAD_URL;
  let sizeBytes: number | null = null;
  if (Array.isArray(obj.assets)) {
    const apkAsset = obj.assets.find(
      (item): item is Record<string, unknown> =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as Record<string, unknown>).name === 'string' &&
        String((item as Record<string, unknown>).name)
          .toLowerCase()
          .endsWith('.apk')
    );
    if (apkAsset) {
      if (typeof apkAsset.browser_download_url === 'string' && apkAsset.browser_download_url) {
        downloadUrl = apkAsset.browser_download_url;
      }
      if (typeof apkAsset.size === 'number' && Number.isFinite(apkAsset.size)) {
        sizeBytes = apkAsset.size;
      }
    }
  }

  const publishedAt =
    typeof obj.published_at === 'string'
      ? obj.published_at
      : typeof obj.created_at === 'string'
      ? obj.created_at
      : null;

  return {
    buildNumber: Number.isFinite(buildNumber) ? buildNumber : 0,
    version,
    downloadUrl,
    sizeBytes,
    publishedAt,
    releaseNotes: body.trim(),
  };
}

export function evaluateApkUpdateStatus(input: {
  installedBuild: number;
  installedVersion: string;
  remoteManifest: RemoteVersionManifest | null;
  githubRelease: GithubReleaseBuildInfo | null;
}): ApkUpdateStatus {
  const installedBuild = Math.max(0, Math.floor(input.installedBuild || 0));
  const installedVersion = input.installedVersion || '1.0.1';
  const manifestMinBuild = Math.max(0, Math.floor(input.remoteManifest?.minApkBuild ?? 0));
  const githubBuild = Math.max(0, Math.floor(input.githubRelease?.buildNumber ?? 0));

  const latestBuild = Math.max(manifestMinBuild, githubBuild);
  const candidateManifestVer = input.remoteManifest?.apkVersion || input.remoteManifest?.version;
  const candidateGithubVer = input.githubRelease?.version;

  let latestVersion = installedVersion;
  if (candidateManifestVer && compareSemver(candidateManifestVer, latestVersion) > 0) {
    latestVersion = candidateManifestVer;
  }
  if (candidateGithubVer && compareSemver(candidateGithubVer, latestVersion) > 0) {
    latestVersion = candidateGithubVer;
  }

  const hasNewerBuild = latestBuild > 0 && installedBuild > 0 && latestBuild > installedBuild;
  const hasNewerSemver =
    Boolean(candidateManifestVer || candidateGithubVer) &&
    compareSemver(latestVersion, installedVersion) > 0;

  const hasUpdate = hasNewerBuild || (installedBuild === 0 && hasNewerSemver);
  const forceUpdate =
    hasUpdate ||
    (manifestMinBuild > 0 && installedBuild > 0 && installedBuild < manifestMinBuild);

  const downloadUrl =
    input.githubRelease?.downloadUrl ||
    input.remoteManifest?.apkDownloadUrl ||
    PUBLIC_APK_DOWNLOAD_URL;

  const releaseNotes =
    input.remoteManifest?.releaseNotes ||
    input.githubRelease?.releaseNotes ||
    'Performance improvements, Google Sign-In stability, and live 1-second order feed.';

  return {
    hasUpdate,
    forceUpdate,
    installedBuild,
    installedVersion,
    latestBuild,
    latestVersion,
    downloadUrl,
    sizeBytes: input.githubRelease?.sizeBytes ?? null,
    publishedAt: input.githubRelease?.publishedAt ?? null,
    releaseNotes,
  };
}

export function evaluateWebUpdateStatus(input: {
  isNative: boolean;
  localBuildId: string;
  remoteManifest: RemoteVersionManifest | null;
}): boolean {
  if (input.isNative) return false;
  if (!input.localBuildId || input.localBuildId === 'dev') return false;
  const remoteId = input.remoteManifest?.webBuildId;
  if (!remoteId || remoteId === '1.0.1-dev' || remoteId === 'dev') return false;
  return remoteId !== input.localBuildId;
}

export function formatApkSizeMb(sizeBytes: number | null | undefined): string | null {
  if (!sizeBytes || !Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return null;
  }
  const mb = sizeBytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export function buildShareInviteMessage(): string {
  return [
    'BroPay Smart Wallet — Instant UPI Orders & Rewards',
    '',
    `1) Open Web App: ${PUBLIC_WEB_APP_URL}`,
    `2) Direct Android APK Download: ${PUBLIC_APK_DOWNLOAD_URL}`,
    '',
    'Install the APK directly and sign in with Google in one tap.',
  ].join('\n');
}

async function fetchJsonWithTimeout<T>(
  url: string,
  timeoutMs = 7000
): Promise<T | null> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      cache: 'no-store',
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
      },
    });
    if (!resp.ok) return null;
    return (await resp.json()) as T;
  } catch {
    return null;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

function readCachedGithubRelease(): GithubReleaseBuildInfo | null {
  try {
    const raw = window.localStorage.getItem(GITHUB_RELEASE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      cachedAt?: number;
      data?: GithubReleaseBuildInfo;
    };
    if (
      typeof parsed.cachedAt === 'number' &&
      Date.now() - parsed.cachedAt < GITHUB_RELEASE_CACHE_TTL_MS &&
      parsed.data
    ) {
      return parsed.data;
    }
  } catch {
    // Ignore storage read failure
  }
  return null;
}

function writeCachedGithubRelease(data: GithubReleaseBuildInfo): void {
  try {
    window.localStorage.setItem(
      GITHUB_RELEASE_CACHE_KEY,
      JSON.stringify({ cachedAt: Date.now(), data })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export async function checkForAppUpdates(options: {
  isNative: boolean;
  installedBuild: number;
  installedVersion: string;
  forceRefresh?: boolean;
}): Promise<AppUpdateCheckResult> {
  const localWebBuildId = getCurrentWebBuildId();
  const baseOrigin =
    options.isNative || typeof window === 'undefined'
      ? PUBLIC_WEB_APP_URL
      : window.location.origin;

  const manifestUrl = `${baseOrigin}${VERSION_MANIFEST_PATH}?t=${Date.now()}`;
  const remoteManifest = await fetchJsonWithTimeout<RemoteVersionManifest>(manifestUrl);

  let githubRelease: GithubReleaseBuildInfo | null = null;
  if (options.isNative || options.forceRefresh) {
    githubRelease = options.forceRefresh ? null : readCachedGithubRelease();
    if (!githubRelease) {
      const rawRelease = await fetchJsonWithTimeout<unknown>(GITHUB_LATEST_RELEASE_API);
      githubRelease = parseGithubReleaseBuildInfo(rawRelease);
      if (githubRelease) {
        writeCachedGithubRelease(githubRelease);
      }
    }
  }

  const apkUpdate = evaluateApkUpdateStatus({
    installedBuild: options.installedBuild,
    installedVersion: options.installedVersion,
    remoteManifest,
    githubRelease,
  });

  const webUpdateAvailable = evaluateWebUpdateStatus({
    isNative: options.isNative,
    localBuildId: localWebBuildId,
    remoteManifest,
  });

  return {
    checkedAt: Date.now(),
    isNative: options.isNative,
    installedBuild: options.installedBuild,
    installedVersion: options.installedVersion,
    localWebBuildId,
    webUpdateAvailable,
    remoteManifest,
    githubRelease,
    apkUpdate,
  };
}
