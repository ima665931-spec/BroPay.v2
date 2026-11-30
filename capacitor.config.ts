import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.bropay.wallet',
  appName: 'BroPay',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    allowNavigation: [
      'named-reactor-clvvl.firebaseapp.com',
      'accounts.google.com',
      '*.google.com',
      '*.googleapis.com',
      '*.gstatic.com',
      '*.firebaseapp.com',
    ],
  },
  android: {
    allowMixedContent: true,
    overrideUserAgent:
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
    backgroundColor: '#FFD600',
  },
};

export default config;
