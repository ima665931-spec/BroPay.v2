import React from 'react';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { MessageCircle } from 'lucide-react';

export const TELEGRAM_SUPPORT_URL = 'https://t.me/BroPaySupportTeam';

export async function openTelegramSupport(): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      await Browser.open({ url: TELEGRAM_SUPPORT_URL });
      return;
    }
    window.location.assign(TELEGRAM_SUPPORT_URL);
  } catch {
    window.location.assign(TELEGRAM_SUPPORT_URL);
  }
}

export const FloatingTelegramSupport: React.FC = () => {
  return (
    <a
      href={TELEGRAM_SUPPORT_URL}
      target={Capacitor.isNativePlatform() ? undefined : '_blank'}
      rel="noopener noreferrer"
      onClick={(e) => {
        if (Capacitor.isNativePlatform()) {
          e.preventDefault();
          void openTelegramSupport();
        }
      }}
      data-testid="floating-telegram-support"
      aria-label="Contact BroPay Telegram Support"
      title="24/7 Telegram Support (@BroPaySupportTeam)"
      className="fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-40 inline-flex items-center gap-2 h-11 px-4 rounded-full bg-[#229ED9] hover:bg-[#1b8ec6] active:scale-95 text-white shadow-lg shadow-sky-900/20 border border-sky-300/40 transition-all"
    >
      <MessageCircle className="w-4 h-4 shrink-0 fill-white/15" />
      <span className="text-xs font-extrabold tracking-tight">Support</span>
    </a>
  );
};
