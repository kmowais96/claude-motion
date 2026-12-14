import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Ember} from './visuals';
import {GRADES, R, RF, RW, Timeline} from './theme';

/**
 * Reel cover. Everything that must read sits inside the centre 1080×1440,
 * the 3:4 crop Instagram shows on the profile grid.
 */
export const ReelCover: React.FC<{tl: Timeline}> = ({tl}) => (
  <AbsoluteFill style={{background: R.bg, color: R.ash}}>
    <AbsoluteFill style={{background: 'radial-gradient(120% 60% at 50% 108%, rgba(255,90,20,0.45) 0%, rgba(138,42,8,0.3) 38%, rgba(9,6,5,0) 72%)'}} />
    <Ember x={RW / 2} y={600} r={22} t={0.4} power={1.2} />
    <div style={{position: 'absolute', top: 820, left: 80, right: 80, textAlign: 'center'}}>
      <div style={{fontFamily: RF.mono, fontSize: 24, letterSpacing: '0.3em', color: R.emberHi, marginBottom: 26}}>SORTED BY EVIDENCE</div>
      <div style={{fontFamily: RF.display, fontWeight: 600, fontSize: 112, lineHeight: 0.98, letterSpacing: '-0.015em'}}>
        What does <span style={{fontStyle: 'italic', color: R.emberHi}}>Jahannam</span> actually look like?
      </div>
      <div style={{display: 'flex', gap: 12, justifyContent: 'center', marginTop: 48}}>
        {GRADES.map((g) => (
          <div key={g.id} style={{display: 'flex', alignItems: 'center', gap: 9, padding: '10px 16px', borderRadius: 999, border: `2px solid ${(R as Record<string, string>)[g.id]}`, fontFamily: RF.mono, fontWeight: 600, fontSize: 20, letterSpacing: '0.12em'}}>
            <span style={{width: 13, height: 13, borderRadius: 7, background: (R as Record<string, string>)[g.id]}} />
            {g.label}
          </div>
        ))}
      </div>
    </div>
    <div style={{position: 'absolute', top: 1560, width: RW, textAlign: 'center', fontFamily: RF.mono, fontSize: 22, letterSpacing: '0.26em', color: R.muted}}>
      {tl.brand.toUpperCase()}
    </div>
  </AbsoluteFill>
);
