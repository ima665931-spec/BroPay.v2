import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const pkgPath = path.resolve(__dirname, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8')) as {version?: string};
const appVersion = pkg.version || '1.0.1';
const webBuildId = `${appVersion}-${Date.now()}`;

export default defineConfig(() => {
  return {
    define: {
      __BROPAY_APP_VERSION__: JSON.stringify(appVersion),
      __BROPAY_WEB_BUILD_ID__: JSON.stringify(webBuildId),
    },
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ and stamps dist/version.json with the exact
      // webBuildId so older open browser tabs and APKs detect new deployments automatically.
      {
        name: 'copy-unbundled-src-assets-and-version',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          if (fs.existsSync(distDir)) {
            const versionPayload = {
              version: appVersion,
              webBuildId,
              builtAt: new Date().toISOString(),
              apkVersion: appVersion,
              minApkBuild: 1,
              apkDownloadUrl:
                'https://github.com/ima665931-spec/BroPay.v2/releases/latest/download/BroPay-Android.apk',
              releaseNotes:
                'Includes native Chrome Custom Tabs Google Sign-In, 1-second live order desk refresh, and seamless in-place APK updates.',
            };
            fs.writeFileSync(
              path.resolve(distDir, 'version.json'),
              JSON.stringify(versionPayload, null, 2) + '\n',
              'utf-8'
            );
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
