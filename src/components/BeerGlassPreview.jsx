import React from 'react';
import { srmToHex } from '../utils/brewingMath.js';

/**
 * Ilustración SVG realista de vaso cervecero pint con color dinámico SRM/EBC y turbidez opcional
 */
export function BeerGlassPreview({ srm = 6, ebc = 11.8, styleCode = '18B', size = 'md' }) {
  const hex = srmToHex(srm);
  const isHazy = styleCode === '21B' || styleCode === '10A';
  const isDark = srm >= 24;
  const foamColor = srm >= 28 ? '#D6B89C' : srm >= 18 ? '#EFE0CF' : '#FFFBEB';

  const dimensions =
    size === 'sm' ? 'w-14 h-20' : size === 'lg' ? 'w-28 h-40' : 'w-20 h-28';

  return (
    <div className="flex flex-col items-center">
      <div className={`relative ${dimensions} flex items-center justify-center`}>
        <svg viewBox="0 0 100 140" className="w-full h-full drop-shadow-[0_10px_18px_rgba(0,0,0,0.55)]">
          <defs>
            <linearGradient id={`beerGrad-${size}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={hex} stopOpacity={isHazy ? '0.96' : '0.92'} />
              <stop offset="45%" stopColor={hex} stopOpacity="1" />
              <stop offset="100%" stopColor="#000000" stopOpacity={isDark ? '0.45' : '0.2'} />
            </linearGradient>
            <linearGradient id={`glassShine-${size}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
              <stop offset="22%" stopColor="rgba(255,255,255,0.06)" />
              <stop offset="80%" stopColor="rgba(255,255,255,0.0)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.16)" />
            </linearGradient>
            <clipPath id={`pintClip-${size}`}>
              <path d="M18 14 L82 14 L72 128 Q71 134 65 134 L35 134 Q29 134 28 128 Z" />
            </clipPath>
          </defs>

          {/* Contorno exterior del vaso */}
          <path
            d="M16 12 L84 12 L74 129 Q72.5 136 65 136 L35 136 Q27.5 136 26 129 Z"
            fill="#0b1120"
            stroke="#475569"
            strokeWidth="2.5"
          />

          <g clipPath={`url(#pintClip-${size})`}>
            {/* Líquido cervecero */}
            <rect x="14" y="28" width="72" height="108" fill={`url(#beerGrad-${size})`} />
            {isHazy && (
              <rect x="14" y="28" width="72" height="108" fill="rgba(255,245,215,0.14)" />
            )}

            {/* Burbujas sutiles */}
            {!isDark && (
              <g fill="rgba(255,255,255,0.32)">
                <circle cx="38" cy="112" r="1.4" />
                <circle cx="52" cy="96" r="1.1" />
                <circle cx="60" cy="118" r="1.5" />
                <circle cx="44" cy="74" r="1.0" />
                <circle cx="64" cy="82" r="1.2" />
                <circle cx="48" cy="52" r="1.3" />
              </g>
            )}

            {/* Corona de espuma */}
            <path
              d="M14 14 L86 14 L86 30 Q74 34 62 29 Q50 35 38 30 Q26 34 14 29 Z"
              fill={foamColor}
            />
            {/* Brillo cristal */}
            <rect x="14" y="12" width="72" height="126" fill={`url(#glassShine-${size})`} />
          </g>

          {/* Base gruesa del vaso */}
          <path d="M29 127 L71 127 L69 134 L31 134 Z" fill="rgba(255,255,255,0.08)" />
        </svg>
      </div>
      <div className="mt-1.5 text-center">
        <div className="font-mono text-xs font-bold text-amber-400">{srm.toFixed(1)} SRM</div>
        <div className="font-mono text-[11px] text-slate-400">{ebc.toFixed(1)} EBC</div>
      </div>
    </div>
  );
}
