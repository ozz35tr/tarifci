import React, { useState } from 'react';
import { Download, Smartphone, X, Share2, PlusSquare } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // If already installed, hide
  if (isInstalled) {
    return null;
  }

  // Chromium / Android / Desktop flow
  if (isInstallable) {
    return (
      <button
        onClick={install}
        className={`flex items-center gap-2 font-medium transition-all shadow-sm rounded-xl cursor-pointer ${
          compact
            ? 'px-3 py-1.5 text-xs bg-orange-600 text-white hover:bg-orange-700'
            : 'px-4 py-2 text-sm bg-orange-600 text-white hover:bg-orange-700 hover:shadow active:scale-95'
        }`}
        title="Uygulamayı Cihazınıza Yükleyin"
      >
        <Download className="w-4 h-4" />
        <span>Uygulamayı Yükle</span>
      </button>
    );
  }

  // iOS Safari flow
  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center gap-2 font-medium transition-all rounded-xl cursor-pointer ${
            compact
              ? 'px-2.5 py-1.5 text-xs border border-orange-200 text-orange-700 hover:bg-orange-50'
              : 'px-3.5 py-2 text-xs border border-orange-200 text-orange-800 bg-orange-50/70 hover:bg-orange-100/70'
          }`}
          title="iPhone / iPad için Ana Ekrana Ekle"
        >
          <Smartphone className="w-4 h-4 text-orange-600" />
          <span>Uygulamayı Ekle</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-stone-900 p-6 shadow-2xl border border-stone-200 dark:border-stone-800 text-stone-900 dark:text-stone-100">
              <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-orange-600 flex items-center justify-center text-white font-bold text-base shadow-sm">
                    TC
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-stone-900 dark:text-stone-100">Tariffci PWA</h3>
                    <p className="text-xs text-stone-500 dark:text-stone-400">iPhone / iPad Kurulum Rehberi</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 hover:bg-stone-100 dark:hover:bg-stone-800 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mt-4 space-y-3.5 text-sm text-stone-600 dark:text-stone-300">
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-orange-100 dark:bg-stone-800 text-orange-700 dark:text-orange-400 flex items-center justify-center shrink-0 font-bold text-xs ring-1 ring-orange-200 dark:ring-stone-700">
                    1
                  </div>
                  <div>
                    Safari tarayıcısının alt menüsündeki <Share2 className="w-4 h-4 inline-block text-blue-500 mx-0.5" /> <strong>Paylaş</strong> simgesine dokunun.
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-orange-100 dark:bg-stone-800 text-orange-700 dark:text-orange-400 flex items-center justify-center shrink-0 font-bold text-xs ring-1 ring-orange-200 dark:ring-stone-700">
                    2
                  </div>
                  <div>
                    Açılan menüde aşağı kaydırarak <PlusSquare className="w-4 h-4 inline-block text-stone-700 dark:text-stone-300 mx-0.5" /> <strong>Ana Ekrana Ekle</strong> seçeneğini seçin.
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-lg bg-orange-100 dark:bg-stone-800 text-orange-700 dark:text-orange-400 flex items-center justify-center shrink-0 font-bold text-xs ring-1 ring-orange-200 dark:ring-stone-700">
                    3
                  </div>
                  <div>
                    Sağ üst köşedeki <strong>Ekle</strong> butonuna basarak uygulamayı telefonunuzun ana ekranından direkt kullanın!
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full rounded-xl bg-orange-600 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-orange-700 transition cursor-pointer"
              >
                Anladım
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
