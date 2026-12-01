package com.bropay.wallet;

import android.os.Build;
import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.concurrent.Executor;

@CapacitorPlugin(name = "BiometricAuth")
public class BiometricAuthPlugin extends Plugin {

    private int getAllowedAuthenticators() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            return BiometricManager.Authenticators.BIOMETRIC_STRONG
                | BiometricManager.Authenticators.BIOMETRIC_WEAK
                | BiometricManager.Authenticators.DEVICE_CREDENTIAL;
        }
        return BiometricManager.Authenticators.BIOMETRIC_STRONG
            | BiometricManager.Authenticators.BIOMETRIC_WEAK;
    }

    @PluginMethod
    public void isAvailable(PluginCall call) {
        BiometricManager biometricManager = BiometricManager.from(getContext());
        int strongResult = biometricManager.canAuthenticate(
            BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.BIOMETRIC_WEAK
        );
        int allResult = biometricManager.canAuthenticate(getAllowedAuthenticators());
        boolean biometricReady = strongResult == BiometricManager.BIOMETRIC_SUCCESS;
        boolean deviceCredentialReady = allResult == BiometricManager.BIOMETRIC_SUCCESS;

        JSObject ret = new JSObject();
        ret.put("isAvailable", biometricReady || deviceCredentialReady);
        ret.put("hasBiometrics", biometricReady);
        ret.put("statusCode", allResult);
        call.resolve(ret);
    }

    @PluginMethod
    public void authenticate(PluginCall call) {
        String title = call.getString("title", "Unlock BroPay Vault");
        String subtitle = call.getString("subtitle", "Verify using Face Unlock, Fingerprint, or device lock");
        String negativeButton = call.getString("negativeButtonText", "Use Vault PIN");

        if (getActivity() == null) {
            call.reject("Activity unavailable for biometric authentication");
            return;
        }

        BiometricManager biometricManager = BiometricManager.from(getContext());
        int canAuth = biometricManager.canAuthenticate(getAllowedAuthenticators());
        if (canAuth != BiometricManager.BIOMETRIC_SUCCESS) {
            call.reject("Biometric or device lock is not configured on this device", String.valueOf(canAuth));
            return;
        }

        getActivity().runOnUiThread(() -> {
            try {
                Executor executor = ContextCompat.getMainExecutor(getContext());
                BiometricPrompt biometricPrompt = new BiometricPrompt(
                    getActivity(),
                    executor,
                    new BiometricPrompt.AuthenticationCallback() {
                        @Override
                        public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                            super.onAuthenticationSucceeded(result);
                            JSObject res = new JSObject();
                            res.put("verified", true);
                            res.put("authenticationType", result.getAuthenticationType());
                            call.resolve(res);
                        }

                        @Override
                        public void onAuthenticationError(int errorCode, @NonNull CharSequence errString) {
                            super.onAuthenticationError(errorCode, errString);
                            call.reject(errString.toString(), String.valueOf(errorCode));
                        }

                        @Override
                        public void onAuthenticationFailed() {
                            super.onAuthenticationFailed();
                            // Let user retry inside native Android prompt; error callback handles cancellation/lockout.
                        }
                    }
                );

                BiometricPrompt.PromptInfo.Builder builder = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle(title)
                    .setSubtitle(subtitle)
                    .setConfirmationRequired(false);

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    builder.setAllowedAuthenticators(getAllowedAuthenticators());
                } else {
                    builder.setAllowedAuthenticators(
                        BiometricManager.Authenticators.BIOMETRIC_STRONG
                            | BiometricManager.Authenticators.BIOMETRIC_WEAK
                    );
                    builder.setNegativeButtonText(negativeButton);
                }

                biometricPrompt.authenticate(builder.build());
            } catch (Exception e) {
                call.reject(e.getMessage() != null ? e.getMessage() : "Biometric prompt failed");
            }
        });
    }
}
