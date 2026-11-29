import React, { useState } from 'react';
import { Check, Copy, FolderTree, Smartphone, Terminal, X } from 'lucide-react';
import { BroPayLogo } from './BroPayLogo';

interface ExpoBlueprintModalProps {
  onClose: () => void;
}

const EXPO_TREE = `expo-app/
├── App.tsx                       # SafeAreaProvider, Auth + Wallet context & RootNavigator
├── app.json                      # Android package com.bropay.wallet, splash & adaptive icon
├── eas.json                      # EAS Build profile ("buildType": "apk")
├── package.json                  # Expo SDK 52, LocalAuthentication, Navigation, AuthSession
└── src/
    ├── constants/
    │   ├── theme.ts              # #FFD600 Primary, #0A0A0A Background, #141414 Cards
    │   └── catalog.ts            # Plans, Onboarding slides & FAQ catalog
    ├── services/
    │   ├── biometricAuth.ts      # Expo LocalAuthentication (Face ID / Fingerprint)
    │   ├── firebaseAuth.ts       # Expo AuthSession + Firebase Google Credential setup
    │   └── walletStore.tsx       # Stateful Wallet, Portfolio, Alerts & Biometric Lock
    ├── navigation/
    │   ├── RootNavigator.tsx     # Splash -> Onboarding -> Auth -> MainTabs + Stack screens
    │   └── MainTabs.tsx          # Bottom Tabs: Home, Order, Portfolio, Wallet, Profile (gated)
    ├── components/
    │   ├── BiometricLockGate.tsx # Face ID / Fingerprint gate & AppState auto-relock
    │   ├── BroPayLogo.tsx        # Yellow + Black Vector SVG Logo
    │   ├── PlanCard.tsx          # Investment Plan card with ROI, duration, risk
    │   ├── ReturnsCalculator.tsx # Interactive Lumpsum & SIP returns engine
    │   └── TransactionRow.tsx    # Reusable ledger item
    └── screens/
        ├── SplashScreen.tsx
        ├── OnboardingScreen.tsx
        ├── AuthScreen.tsx
        ├── HomeScreen.tsx
        ├── WalletScreen.tsx
        ├── OrderScreen.tsx       # 1-second live sliding order feed + plans & alerts
        ├── PlanDetailScreen.tsx
        ├── PortfolioScreen.tsx
        ├── ProfileScreen.tsx
        ├── NotificationsScreen.tsx
        ├── TransactionDetailScreen.tsx
        └── StatusResultScreen.tsx`;

const EAS_COMMAND = `cd expo-app && npm install && npx eas-cli build -p android --profile preview`;

export const ExpoBlueprintModal: React.FC<ExpoBlueprintModalProps> = ({ onClose }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(EAS_COMMAND);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expo-blueprint-title"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white border border-neutral-200 shadow-2xl p-6 max-h-[88vh] overflow-y-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Smartphone className="w-5 h-5 text-amber-600" />
            <h2 id="expo-blueprint-title" className="text-lg font-bold text-neutral-950">
              Expo Mobile Project &amp; APK Build Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Expo guide"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Logo Concept */}
        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <BroPayLogo size="lg" showWordmark={false} />
          <div>
            <h3 className="text-sm font-bold text-neutral-950">
              BroPay Logo Concept (Yellow + Black)
            </h3>
            <p className="text-xs text-neutral-600 mt-1 leading-relaxed">
              A rounded-square vault tile in #FFD600 housing a bold geometric &ldquo;B&rdquo;
              cutout in #0A0A0A with an angled upper-right growth wedge—communicating
              instant wallet liquidity and upward compounding returns at 24px or 512px
              Play Store icon scale.
            </p>
          </div>
        </div>

        {/* Folder Structure */}
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-neutral-700 mb-2">
            <FolderTree className="w-4 h-4 text-amber-600" />
            <span>Included Expo Managed Workflow Structure (/expo-app)</span>
          </div>
          <pre className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 text-xs font-mono text-neutral-800 overflow-x-auto leading-relaxed">
            {EXPO_TREE}
          </pre>
        </div>

        {/* EAS APK Build */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-700">
              <Terminal className="w-4 h-4 text-amber-600" />
              <span>Build Android APK via EAS</span>
            </div>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:underline min-h-[32px]"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy command'}</span>
            </button>
          </div>
          <pre className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs font-mono text-amber-700 overflow-x-auto">
            {EAS_COMMAND}
          </pre>
        </div>
      </div>
    </div>
  );
};
