import { useState } from 'react';

interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      {!imgError ? (
        <img
          src="/assets/aistudio/BriefReady_Neon_Orbital_Emblem_c6b5acb8.png"
          alt="BriefReady emblem"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-8 w-8 rounded-full object-cover ring-2 ring-indigo-200/90 shadow-sm shadow-indigo-500/20 shrink-0"
        />
      ) : (
        <div
          aria-hidden="true"
          className="h-8 w-8 rounded-full bg-gradient-to-br from-violet-600 via-indigo-600 to-cyan-500 flex items-center justify-center text-xs font-bold text-white shadow-sm shrink-0"
        >
          BR
        </div>
      )}
      {!compact && (
        <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Brief
          <span className="bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-500 bg-clip-text text-transparent">
            Ready
          </span>
        </span>
      )}
    </div>
  );
}
