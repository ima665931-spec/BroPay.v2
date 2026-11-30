import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FolderTree,
  Smartphone,
  Terminal,
  X,
} from 'lucide-react';

interface ExpoBlueprintModalProps {
  onClose: () => void;
}

const CAPACITOR_STRUCTURE = `BroPay Android APK (Capacitor + Full Web Features)
├── capacitor.config.ts                     # com.bropay.wallet · HTTPS WebView + Google Auth
├── android/
│   ├── app/src/main/AndroidManifest.xml    # UPI app intents (GPay, PhonePe, Paytm, BHIM)
│   └── app/src/main/res/mipmap-*/          # Generated BroPay Gold + Obsidian APK icons
├── assets/
│   ├── icon-only.png (1024x1024)           # High-res launcher icon
│   └── splash.png (2732x2732)              # #FFD600 branded splash screen
└── .github/workflows/build-android-apk.yml # Auto-builds BroPay-Android.apk on push`;

const LOCAL_APK_COMMAND = `npm install && npm run build && npx cap sync android && cd android && ./gradlew assembleDebug`;

export const ExpoBlueprintModal: React.FC<ExpoBlueprintModalProps> = ({ onClose }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(LOCAL_APK_COMMAND);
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
      <div className="w-full max-w-2xl rounded-2xl bg-white border border-neutral-200 shadow-2xl p-6 max-h-[88vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Smartphone className="w-5 h-5 text-amber-600" />
            <h2 id="expo-blueprint-title" className="text-lg font-bold text-neutral-950">
              BroPay Android APK &amp; Auto-Build Guide
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Android APK guide"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Generated BroPay APK Icon Preview */}
        <div className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <img
            src="/src/assets/images/bropay_apk_icon_1796054197583.jpg"
            alt="BroPay Android APK launcher icon"
            className="w-16 h-16 rounded-2xl border border-amber-300 shadow-xs object-cover shrink-0"
          />
          <div>
            <h3 className="text-sm font-bold text-neutral-950">
              BroPay Official Android APK Icon (Adaptive + Round)
            </h3>
            <p className="text-xs text-neutral-600 mt-1 leading-relaxed">
              Full-bleed #FFD600 gold icon with geometric obsidian &ldquo;B&rdquo; and upward
              growth cut, pre-rendered across all Android mipmap densities (mdpi to xxxhdpi)
              along with branded splash screens.
            </p>
          </div>
        </div>

        {/* GitHub Actions 1-Click APK Download */}
        <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
            <Download className="w-4 h-4 text-amber-700" />
            <span>How to Download Your Ready-to-Install APK (100% Web Features)</span>
          </div>
          <ol className="list-decimal list-inside text-xs text-neutral-700 space-y-1 leading-relaxed">
            <li>Push this project to your GitHub repository (<span className="font-mono font-semibold">main</span> branch).</li>
            <li>Open your GitHub repo &rarr; <strong>Actions</strong> &rarr; <strong>Build BroPay Android APK</strong>.</li>
            <li>Download the <strong>BroPay-Android-APK</strong> artifact (<span className="font-mono font-semibold">BroPay-Android.apk</span>) and install it on Android.</li>
          </ol>
        </div>

        {/* Folder Structure */}
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-neutral-700 mb-2">
            <FolderTree className="w-4 h-4 text-amber-600" />
            <span>Android APK Project &amp; CI Workflow Structure</span>
          </div>
          <pre className="p-4 rounded-xl bg-neutral-50 border border-neutral-200 text-xs font-mono text-neutral-800 overflow-x-auto leading-relaxed">
            {CAPACITOR_STRUCTURE}
          </pre>
        </div>

        {/* Local Gradle Build Command */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-700">
              <Terminal className="w-4 h-4 text-amber-600" />
              <span>Optional: Build APK Locally (Android Studio / JDK 21)</span>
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
            {LOCAL_APK_COMMAND}
          </pre>
        </div>
      </div>
    </div>
  );
};
