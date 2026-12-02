package com.bropay.wallet;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "ApkUpdater")
public class ApkUpdaterPlugin extends Plugin {

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private volatile File pendingInstallFile = null;

    @PluginMethod
    public void canInstallPackages(PluginCall call) {
        boolean canInstall = true;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            canInstall = getContext().getPackageManager().canRequestPackageInstalls();
        }
        JSObject ret = new JSObject();
        ret.put("canInstall", canInstall);
        call.resolve(ret);
    }

    @PluginMethod
    public void openUnknownSourcesSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && getActivity() != null) {
            Intent intent = new Intent(
                Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                Uri.parse("package:" + getContext().getPackageName())
            );
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getActivity().startActivity(intent);
        }
        call.resolve();
    }

    @PluginMethod
    public void installDownloadedApk(PluginCall call) {
        if (pendingInstallFile == null || !pendingInstallFile.exists()) {
            File dir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            File fallback = dir != null ? new File(dir, "BroPay-Android.apk") : null;
            if (fallback == null || !fallback.exists()) {
                call.reject("Downloaded APK file not found.");
                return;
            }
            pendingInstallFile = fallback;
        }
        launchPackageInstaller(pendingInstallFile, call);
    }

    @PluginMethod
    public void downloadAndInstall(PluginCall call) {
        String downloadUrl = call.getString("url", "");
        if (downloadUrl == null || downloadUrl.trim().isEmpty()) {
            call.reject("Missing APK download URL.");
            return;
        }

        emitProgress(0, 0, -1, "starting");

        executor.execute(() -> {
            HttpURLConnection conn = null;
            try {
                File downloadDir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (downloadDir == null) {
                    downloadDir = getContext().getCacheDir();
                }
                if (!downloadDir.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    downloadDir.mkdirs();
                }
                File tempFile = new File(downloadDir, "BroPay-Android.apk.tmp");
                File targetFile = new File(downloadDir, "BroPay-Android.apk");

                String currentUrl = downloadUrl.trim();
                for (int redirect = 0; redirect < 6; redirect++) {
                    URL url = new URL(currentUrl);
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("User-Agent", "BroPay-Android-Updater");
                    int code = conn.getResponseCode();
                    if (code == HttpURLConnection.HTTP_MOVED_PERM
                        || code == HttpURLConnection.HTTP_MOVED_TEMP
                        || code == HttpURLConnection.HTTP_SEE_OTHER
                        || code == 307
                        || code == 308) {
                        String nextLocation = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (nextLocation == null || nextLocation.isEmpty()) {
                            throw new IllegalStateException("Redirect location missing");
                        }
                        currentUrl = new URL(url, nextLocation).toString();
                        continue;
                    }
                    break;
                }

                if (conn == null) {
                    throw new IllegalStateException("Could not establish download connection");
                }
                int responseCode = conn.getResponseCode();
                if (responseCode < 200 || responseCode >= 300) {
                    throw new IllegalStateException("Server returned HTTP " + responseCode);
                }

                long totalBytes = conn.getContentLengthLong();
                long downloaded = 0;
                int lastPercent = -1;

                try (InputStream in = new BufferedInputStream(conn.getInputStream());
                     FileOutputStream out = new FileOutputStream(tempFile)) {
                    byte[] buffer = new byte[16384];
                    int read;
                    while ((read = in.read(buffer)) != -1) {
                        out.write(buffer, 0, read);
                        downloaded += read;
                        int pct = totalBytes > 0
                            ? (int) Math.min(99, (downloaded * 100L) / totalBytes)
                            : -1;
                        if (pct != lastPercent && (pct < 0 || pct - lastPercent >= 2)) {
                            lastPercent = pct;
                            emitProgress(pct, downloaded, totalBytes, "downloading");
                        }
                    }
                    out.flush();
                }

                if (targetFile.exists()) {
                    //noinspection ResultOfMethodCallIgnored
                    targetFile.delete();
                }
                if (!tempFile.renameTo(targetFile)) {
                    throw new IllegalStateException("Failed to finalize downloaded APK file");
                }

                pendingInstallFile = targetFile;
                emitProgress(100, downloaded, totalBytes, "ready");

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    && !getContext().getPackageManager().canRequestPackageInstalls()) {
                    if (getActivity() != null) {
                        Intent permIntent = new Intent(
                            Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:" + getContext().getPackageName())
                        );
                        permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        getActivity().startActivity(permIntent);
                    }
                    JSObject res = new JSObject();
                    res.put("started", false);
                    res.put("needsPermission", true);
                    res.put("filePath", targetFile.getAbsolutePath());
                    call.resolve(res);
                    return;
                }

                launchPackageInstaller(targetFile, call);
            } catch (Exception e) {
                emitProgress(0, 0, -1, "error");
                call.reject(e.getMessage() != null ? e.getMessage() : "APK download failed");
            } finally {
                if (conn != null) {
                    conn.disconnect();
                }
            }
        });
    }

    private void launchPackageInstaller(File apkFile, PluginCall call) {
        if (getActivity() == null) {
            call.reject("Activity unavailable for APK installer");
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                String authority = getContext().getPackageName() + ".fileprovider";
                Uri contentUri = FileProvider.getUriForFile(getContext(), authority, apkFile);
                Intent installIntent = new Intent(Intent.ACTION_VIEW);
                installIntent.setDataAndType(contentUri, "application/vnd.android.package-archive");
                installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(installIntent);

                JSObject res = new JSObject();
                res.put("started", true);
                res.put("needsPermission", false);
                res.put("filePath", apkFile.getAbsolutePath());
                call.resolve(res);
            } catch (Exception e) {
                call.reject(e.getMessage() != null ? e.getMessage() : "Unable to open APK installer");
            }
        });
    }

    private void emitProgress(int percent, long downloadedBytes, long totalBytes, String state) {
        JSObject data = new JSObject();
        data.put("percent", percent);
        data.put("downloadedBytes", downloadedBytes);
        data.put("totalBytes", totalBytes);
        data.put("state", state);
        notifyListeners("apkDownloadProgress", data);
    }
}
