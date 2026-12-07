import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#111216] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#E86F3A]/60 hover:text-[#FF9466] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Install App</span>
        <span className="sm:hidden">Install</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#111216] px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:border-[#E86F3A]/60 hover:text-[#FF9466] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl lab-card p-6 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-100">
                  Install on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="text-zinc-500 hover:text-zinc-200 text-xs px-1"
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>
              <ol className="text-xs text-zinc-300 space-y-2 leading-relaxed list-decimal list-inside">
                <li>
                  Tap the <strong className="text-zinc-100">Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and tap <strong className="text-zinc-100">Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong className="text-zinc-100">Add</strong> to launch The Coffee Lab offline in standalone mode.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-xl bg-[#E86F3A] hover:bg-[#F47E4A] active:bg-[#C25222] active:scale-[0.98] py-2.5 text-xs font-semibold text-[#070709] transition-all shadow-[0_0_20px_rgba(232,111,58,0.28)]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
