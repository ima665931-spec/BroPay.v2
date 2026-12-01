import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PUBLIC_APK_DOWNLOAD_URL,
  buildShareInviteMessage,
  compareSemver,
  evaluateApkUpdateStatus,
  evaluateWebUpdateStatus,
  formatApkSizeMb,
  parseGithubReleaseBuildInfo,
} from './appUpdate';

test('parseGithubReleaseBuildInfo extracts build number, version, and apk asset URL', () => {
  const parsed = parseGithubReleaseBuildInfo({
    name: 'BroPay Android v1.0.4 (Build #17)',
    body: '- Version: v1.0.4\n- Build #17\n- Direct Download ready.',
    published_at: '2026-12-01T10:00:00Z',
    assets: [
      {
        name: 'BroPay-Android.apk',
        browser_download_url:
          'https://github.com/ima665931-spec/BroPay.v2/releases/download/latest/BroPay-Android.apk',
        size: 7_340_032,
      },
    ],
  });

  assert.ok(parsed);
  assert.equal(parsed.buildNumber, 17);
  assert.equal(parsed.version, '1.0.4');
  assert.equal(parsed.sizeBytes, 7_340_032);
  assert.equal(
    parsed.downloadUrl,
    'https://github.com/ima665931-spec/BroPay.v2/releases/download/latest/BroPay-Android.apk'
  );
});

test('evaluateApkUpdateStatus detects newer GitHub Release build over old installed APK', () => {
  const status = evaluateApkUpdateStatus({
    installedBuild: 5,
    installedVersion: '1.0.1',
    remoteManifest: {
      version: '1.0.1',
      webBuildId: '1.0.1-1700000000',
      apkVersion: '1.0.1',
      minApkBuild: 4,
      apkDownloadUrl: PUBLIC_APK_DOWNLOAD_URL,
    },
    githubRelease: {
      buildNumber: 8,
      version: '1.0.2',
      downloadUrl: PUBLIC_APK_DOWNLOAD_URL,
      sizeBytes: 6_500_000,
      publishedAt: '2026-12-01T10:00:00Z',
      releaseNotes: 'Fix Google sign-in',
    },
  });

  assert.equal(status.hasUpdate, true);
  assert.equal(status.forceUpdate, false);
  assert.equal(status.latestBuild, 8);
  assert.equal(status.latestVersion, '1.0.2');
});

test('evaluateApkUpdateStatus marks forceUpdate when installed build is below minApkBuild', () => {
  const status = evaluateApkUpdateStatus({
    installedBuild: 2,
    installedVersion: '1.0.0',
    remoteManifest: {
      version: '1.0.2',
      webBuildId: '1.0.2-1700000000',
      apkVersion: '1.0.2',
      minApkBuild: 6,
      apkDownloadUrl: PUBLIC_APK_DOWNLOAD_URL,
    },
    githubRelease: null,
  });

  assert.equal(status.hasUpdate, true);
  assert.equal(status.forceUpdate, true);
  assert.equal(status.latestBuild, 6);
});

test('evaluateApkUpdateStatus returns no update when installed build is current', () => {
  const status = evaluateApkUpdateStatus({
    installedBuild: 12,
    installedVersion: '1.0.2',
    remoteManifest: {
      version: '1.0.2',
      webBuildId: '1.0.2-123',
      apkVersion: '1.0.2',
      minApkBuild: 10,
      apkDownloadUrl: PUBLIC_APK_DOWNLOAD_URL,
    },
    githubRelease: {
      buildNumber: 12,
      version: '1.0.2',
      downloadUrl: PUBLIC_APK_DOWNLOAD_URL,
      sizeBytes: 6_500_000,
      publishedAt: '2026-12-01T10:00:00Z',
      releaseNotes: '',
    },
  });

  assert.equal(status.hasUpdate, false);
  assert.equal(status.forceUpdate, false);
});

test('evaluateWebUpdateStatus detects newer Vercel bundle while ignoring dev mode', () => {
  assert.equal(
    evaluateWebUpdateStatus({
      isNative: false,
      localBuildId: 'dev',
      remoteManifest: { version: '1.0.2', webBuildId: '1.0.2-9999' },
    }),
    false
  );

  assert.equal(
    evaluateWebUpdateStatus({
      isNative: false,
      localBuildId: '1.0.1-1000',
      remoteManifest: { version: '1.0.2', webBuildId: '1.0.2-2000' },
    }),
    true
  );

  assert.equal(
    evaluateWebUpdateStatus({
      isNative: true,
      localBuildId: '1.0.1-1000',
      remoteManifest: { version: '1.0.2', webBuildId: '1.0.2-2000' },
    }),
    false
  );
});

test('compareSemver, formatApkSizeMb, and buildShareInviteMessage behave cleanly', () => {
  assert.equal(compareSemver('1.0.2', '1.0.1'), 1);
  assert.equal(compareSemver('1.0.1', '1.0.1'), 0);
  assert.equal(compareSemver('1.0.1', '1.1.0'), -1);
  assert.equal(formatApkSizeMb(7_340_032), '7.0 MB');
  assert.equal(formatApkSizeMb(null), null);
  const msg = buildShareInviteMessage();
  assert.ok(msg.includes('https://bro-pay-v2-lilac.vercel.app'));
  assert.ok(msg.includes('BroPay-Android.apk'));
});
