import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-24 left-4 z-50 flex items-center gap-2 rounded-xl lab-card border-[#E86F3A]/50 px-3.5 py-2 text-xs font-medium text-[#FF9466] shadow-[0_0_25px_rgba(232,111,58,0.22)]"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Full lab available locally</span>
    </div>
  );
};
