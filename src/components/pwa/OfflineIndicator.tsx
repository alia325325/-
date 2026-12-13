import React from 'react';
import { WifiOff, Database } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  return (
    <div className="flex items-center gap-2 text-xs">
      {!isOnline ? (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/10 text-amber-700 border border-amber-500/20 font-medium">
          <WifiOff className="w-3.5 h-3.5 text-amber-600" />
          <span>يعمل بدون إنترنت (محلي)</span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 font-medium">
          <Database className="w-3.5 h-3.5 text-slate-400" />
          <span>حفظ محلي فوري</span>
        </span>
      )}
    </div>
  );
};
