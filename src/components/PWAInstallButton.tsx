import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] border border-[#c9a45c]/40 text-white text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-[#e6cd8d]" />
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
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#11161c] hover:bg-[#182029] border border-[#c9a45c]/40 text-[#e6cd8d] text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Install App</span>
          <span className="sm:hidden">Install</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#11161c] border border-[#c9a45c]/40 p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-royal text-lg font-bold text-white">Install App</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install guide"
                  className="p-1.5 rounded-lg bg-[#182029] hover:bg-[#24303d] text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-slate-300 leading-relaxed">
                <li className="flex items-center gap-2">
                  <span className="text-[#e6cd8d] font-mono font-bold">1.</span>
                  <span className="inline-flex items-center gap-1">
                    Tap <Share className="w-3.5 h-3.5 text-[#7cb8eb]" /> <strong className="text-white">Share</strong> in Safari.
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="text-[#e6cd8d] font-mono font-bold">2.</span>
                  <span>
                    Tap <strong className="text-white">Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-xl bg-[#1c6b4a] hover:bg-[#24835b] text-white text-sm font-semibold transition cursor-pointer"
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
}
