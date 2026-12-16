import React from 'react';
import {clamp01} from '../lib';
import {EC} from './lib';

/** Rosette: concentric eight-point stars (two squares each), blooming behind the ayah. */
export const Rosette: React.FC<{k: number; t: number; size: number}> = ({k, t, size}) => {
  const sq = (r: number, rot: number) =>
    [0, 1, 2, 3].map((i) => {
      const a = rot + (i / 4) * Math.PI * 2;
      return `${Math.cos(a) * r},${Math.sin(a) * r}`;
    }).join(' ');
  return (
    <svg width={size} height={size} viewBox="-100 -100 200 200" style={{overflow: 'visible'}}>
      <g transform={`rotate(${t * 2})`}>
        {[1, 0.74, 0.5].map((r, j) => {
          const p = clamp01(k * 1.6 - j * 0.25);
          return (
            <g key={j} opacity={p} transform={`scale(${p}) rotate(${j * 22.5})`}>
              <polygon points={sq(92 * r, 0)} fill="rgba(255,255,255,0.08)" stroke="#fff" strokeWidth={0.8} />
              <polygon points={sq(92 * r, Math.PI / 4)} fill="rgba(255,255,255,0.08)" stroke="#fff" strokeWidth={0.8} />
            </g>
          );
        })}
        <circle r={98 * clamp01(k * 1.3)} fill="none" stroke="#fff" strokeOpacity={0.7} strokeWidth={0.6} />
        <circle r={36 * clamp01(k * 1.3)} fill="none" stroke={EC.goldHi} strokeWidth={0.8} />
      </g>
    </svg>
  );
};
