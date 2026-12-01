import React, { useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';

interface PullToRefreshProps {
  onRefresh: () => Promise<void> | void;
  children: React.ReactNode;
}

const PULL_THRESHOLD = 64;
const MAX_PULL_PX = 96;

export const PullToRefresh: React.FC<PullToRefreshProps> = ({ onRefresh, children }) => {
  const startYRef = useRef<number | null>(null);
  const [pullPx, setPullPx] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (refreshing) return;
    const scrollTop = typeof window !== 'undefined' ? window.scrollY : 0;
    if (scrollTop > 4) {
      startYRef.current = null;
      return;
    }
    startYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (refreshing || startYRef.current === null) return;
    const currentY = e.touches[0]?.clientY ?? startYRef.current;
    const delta = currentY - startYRef.current;
    if (delta <= 0) {
      setPullPx(0);
      return;
    }
    const eased = Math.min(MAX_PULL_PX, Math.round(delta * 0.45));
    setPullPx(eased);
  };

  const handleTouchEnd = async () => {
    if (startYRef.current === null) return;
    const reached = pullPx >= PULL_THRESHOLD;
    startYRef.current = null;

    if (!reached) {
      setPullPx(0);
      return;
    }

    setRefreshing(true);
    setPullPx(52);
    try {
      await Promise.resolve(onRefresh());
    } finally {
      window.setTimeout(() => {
        setRefreshing(false);
        setPullPx(0);
      }, 350);
    }
  };

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={() => {
        void handleTouchEnd();
      }}
      data-testid="pull-to-refresh-container"
      className="relative"
    >
      {(pullPx > 8 || refreshing) && (
        <div
          style={{ height: `${pullPx}px` }}
          className="w-full flex items-center justify-center overflow-hidden transition-[height] duration-150"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-neutral-200 shadow-xs text-xs font-bold text-neutral-800">
            <RefreshCw
              className={`w-3.5 h-3.5 text-amber-600 ${refreshing ? 'animate-spin' : ''}`}
            />
            <span>
              {refreshing
                ? 'Refreshing wallet & orders...'
                : pullPx >= PULL_THRESHOLD
                ? 'Release to refresh'
                : 'Pull down to refresh'}
            </span>
          </div>
        </div>
      )}
      {children}
    </div>
  );
};
