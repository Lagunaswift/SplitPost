"use client";

export function LogoSvg({ width = 100, height = 36, className = "" }: { width?: number; height?: number; className?: string }) {
  return (
    <svg width={width} height={height} viewBox="0 0 280 72" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {/* Structural elements use currentColor (inherits --navy, auto-flips in dark) */}
      <circle cx="14" cy="36" r="7" fill="currentColor"/>
      <line x1="21" y1="36" x2="34" y2="36" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="nav-beam"/>
      <rect x="38" y="6" width="6" height="24" rx="3" fill="currentColor"/>
      <rect x="38" y="42" width="6" height="24" rx="3" fill="currentColor"/>
      {/* Rose rays */}
      <line x1="44" y1="31" x2="60" y2="11" stroke="var(--rose)" strokeWidth="1.5" strokeLinecap="round" opacity="0.35" className="nav-ray nav-ray-1"/>
      <line x1="44" y1="33.5" x2="60" y2="23" stroke="var(--rose)" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" className="nav-ray nav-ray-2"/>
      {/* Centre ray uses currentColor at low opacity */}
      <line x1="44" y1="36" x2="60" y2="36" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.15" className="nav-ray nav-ray-3"/>
      {/* Sage rays */}
      <line x1="44" y1="38.5" x2="60" y2="49" stroke="var(--sage)" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" className="nav-ray nav-ray-4"/>
      <line x1="44" y1="41" x2="60" y2="61" stroke="var(--sage)" strokeWidth="1.5" strokeLinecap="round" opacity="0.35" className="nav-ray nav-ray-5"/>
      {/* Interference bars — rose */}
      <rect x="64" y="6" width="5" height="7" rx="2.5" fill="var(--rose)" opacity="0.25" className="nav-bar nav-bar-1"/>
      <rect x="64" y="17" width="5" height="12" rx="2.5" fill="var(--rose)" opacity="0.9" className="nav-bar nav-bar-2"/>
      {/* Centre bar — low opacity currentColor */}
      <rect x="64" y="33" width="5" height="6" rx="2.5" fill="currentColor" opacity="0.08" className="nav-bar nav-bar-3"/>
      {/* Interference bars — sage */}
      <rect x="64" y="43" width="5" height="12" rx="2.5" fill="var(--sage)" opacity="0.9" className="nav-bar nav-bar-4"/>
      <rect x="64" y="59" width="5" height="7" rx="2.5" fill="var(--sage)" opacity="0.25" className="nav-bar nav-bar-5"/>
    </svg>
  );
}

export function Wordmark({ className = "", width = 200, height = 60 }: { className?: string; width?: number; height?: number }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`} style={{ width, height }}>
      <LogoSvg width={100} height={36} />
      <span className="font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--navy)]">
        SplitPost
      </span>
    </div>
  );
}

export function LogoMark({ className = "", size = 32 }: { className?: string; size?: number }) {
  return <LogoSvg width={size} height={Math.round(size * 36 / 100)} className={className} />;
}
