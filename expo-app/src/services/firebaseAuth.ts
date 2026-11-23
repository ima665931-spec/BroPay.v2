import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithCredential,
  signOut,
} from 'firebase/auth';

WebBrowser.maybeCompleteAuthSession();

// Replace with your Firebase project config from Firebase Console
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? 'YOUR_FIREBASE_API_KEY',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? 'bropay-app.firebaseapp.com',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? 'bropay-app',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? 'YOUR_FIREBASE_APP_ID',
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const firebaseAuth = getAuth(app);

/**
 * Hook for Google OAuth using Expo AuthSession.
 * Supply your Android/Web OAuth Client IDs via EXPO_PUBLIC_ env vars.
 */
export function useBroPayGoogleAuth() {
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? 'YOUR_WEB_CLIENT_ID',
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
  });

  const signInWithGoogleToken = async (idToken: string) => {
    const credential = GoogleAuthProvider.credential(idToken);
    return signInWithCredential(firebaseAuth, credential);
  };

  return {
    request,
    response,
    promptAsync,
    signInWithGoogleToken,
    signOutUser: () => signOut(firebaseAuth),
  };
}
