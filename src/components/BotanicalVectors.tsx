import React from 'react';

export function MazorcaCacaoSVG({ className = 'w-32 h-32' }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 260" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="cacaoGrad" x1="30" y1="20" x2="170" y2="240" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="45%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#451A03" />
        </linearGradient>
        <linearGradient id="cacaoHighlight" x1="60" y1="30" x2="120" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#92400E" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M96 8C96 8 102 24 100 34" stroke="#78350F" strokeWidth="8" strokeLinecap="round" />
      <path
        d="M100 28C138 28 164 78 162 135C160 192 132 238 100 248C68 238 40 192 38 135C36 78 62 28 100 28Z"
        fill="url(#cacaoGrad)"
      />
      <path d="M100 32C118 85 118 185 100 244" stroke="#451A03" strokeWidth="3.5" strokeOpacity="0.6" />
      <path d="M82 36C66 90 66 180 84 238" stroke="#451A03" strokeWidth="3" strokeOpacity="0.5" />
      <path d="M118 36C134 90 134 180 116 238" stroke="#451A03" strokeWidth="3" strokeOpacity="0.5" />
      <ellipse cx="78" cy="115" rx="14" ry="52" transform="rotate(-8 78 115)" fill="url(#cacaoHighlight)" />
    </svg>
  );
}

export function GranoCafeSVG({ className = 'w-20 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 180" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="coffeeBeanGrad" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#92400E" />
          <stop offset="55%" stopColor="#451A03" />
          <stop offset="100%" stopColor="#1C0A00" />
        </radialGradient>
      </defs>
      <ellipse cx="70" cy="90" rx="52" ry="74" fill="url(#coffeeBeanGrad)" />
      <path
        d="M68 22C54 55 86 95 66 158"
        stroke="#FDE68A"
        strokeOpacity="0.35"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M71 22C57 55 89 95 69 158"
        stroke="#0C0400"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}
