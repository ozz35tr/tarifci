import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 left-4 right-4 md:right-auto md:w-auto z-50 flex items-center gap-2.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-medium text-white shadow-lg animate-in slide-in-from-bottom-2">
      <WifiOff className="w-4 h-4 shrink-0 animate-pulse" />
      <span>Çevrimdışı moddasınız. Kayıtlı tarifler önbellekten görüntüleniyor.</span>
    </div>
  );
};
