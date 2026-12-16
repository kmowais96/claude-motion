import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Img, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {Grain} from '../components/primitives';
import {clamp01, easeIn, easeInOut, easeOut, lerp, prog, sp} from '../lib';
import {Rosette} from './parts';
import {EC, EF, EFPS, ETL, WORDS} from './lib';

const {open, r1, all, q, fin, shots, stamps, rules} = ETL;
const SHOT_END = [...shots.slice(1), ETL.duration + 1];

const useElephantFonts = () => {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => {
    Promise.all([
      document.fonts.load('italic 400 100px "Instrument Serif"'),
      document.fonts.load('400 100px "Instrument Serif"'),
      document.fonts.load('600 20px "JetBrains Mono"'),
      document.fonts.load('900 20px "Inter Variable"'),
      document.fonts.load('700 80px "Amiri"', 'هذا خلق الله'),
    ]).then(() => continueRender(h));
  }, [h]);
};

const outline = (px: number): React.CSSProperties => ({
  WebkitTextStroke: `${px}px ${EC.ink}`,
  paintOrder: 'stroke fill',
});

/** Full-bleed illustrations with a slow push/pull and a short crossfade between them. */
const Shots: React.FC<{t: number}> = ({t}) => (
  <>
    {shots.map((s, i) => {
      const end = SHOT_END[i];
      if (t < s - 0.05 || t > end + 0.6) return null;
      const k = clamp01((t - s) / (end - s + 0.6));
      const zoomIn = i % 2 === 0;
      const scale = zoomIn ? lerp(1.0, 1.12, k) : lerp(1.14, 1.02, k);
      const x = (i % 3 === 1 ? -1 : 1) * lerp(-14, 14, k);
      const fade = i === 0 ? 1 : prog(t, s, s + 0.45, easeInOut);
      const punch = i === 0 ? 0 : 1 - prog(t, s, s + 0.6, easeOut);
      return (
        <AbsoluteFill key={i} style={{opacity: fade}}>
          <Img
            src={staticFile(`elephant/shot${String(i + 1).padStart(2, '0')}.png`)}
            style={{width: '100%', height: '100%', objectFit: 'cover', transform: `translateX(${x}px) scale(${scale + punch * 0.06})`}}
          />
        </AbsoluteFill>
      );
    })}
  </>
);

const RulePill: React.FC<{t: number}> = ({t}) => (
  <>
    {rules.map(([a, b, label], i) => {
      const vis = prog(t, a as number, (a as number) + 0.35, easeOut) * (1 - prog(t, b as number, (b as number) + 0.3, easeIn));
      if (vis <= 0) return null;
      return (
        <div key={i} style={{position: 'absolute', top: 120, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: vis, transform: `translateY(${(1 - vis) * -20}px)`}}>
          <div style={{fontFamily: EF.mono, fontWeight: 600, fontSize: 34, letterSpacing: '0.14em', color: '#fff', background: 'rgba(42,26,16,0.72)', border: `3px solid ${EC.goldHi}`, borderRadius: 999, padding: '12px 30px'}}>
            {label as string}
          </div>
        </div>
      );
    })}
  </>
);

/** Big yellow fact stamps, one at a time. */
const Stamps: React.FC<{t: number; f: number}> = ({t, f}) => (
  <>
    {stamps.map(([a, text, hero], i) => {
      const start = a as number;
      const next = i + 1 < stamps.length ? (stamps[i + 1][0] as number) : fin.gold;
      const cut = SHOT_END[shots.findIndex((x, j) => start >= x && start < SHOT_END[j])];
      const end = Math.min(next - 0.1, cut - 0.15, start < open.title ? open.title - 0.1 : Infinity, start + (i === stamps.length - 1 ? 9 : 4.2));
      if (t < start || t > end + 0.35) return null;
      const s = sp(f, start, {damping: hero ? 9 : 12, stiffness: 220, mass: 0.7}, EFPS);
      const out = prog(t, end, end + 0.3, easeIn);
      const str = text as string;
      const lines = str.split('|');
      const size = Math.min(hero ? 138 : 112, 1650 / Math.max(6, ...lines.map((l) => l.length)));
      return (
        <div key={i} style={{position: 'absolute', top: 230, left: 50, right: 50, textAlign: 'center'}}>
          <span
            style={{
              display: 'inline-block',
              fontFamily: EF.sans,
              fontWeight: 900,
              fontSize: size,
              lineHeight: 1.02,
              letterSpacing: '-0.01em',
              color: EC.goldHi,
              ...outline(16),
              filter: 'drop-shadow(0 10px 18px rgba(0,0,0,0.35))',
              transform: `scale(${lerp(1.5, 1, s) * (1 - out * 0.15)}) rotate(${(1 - s) * -4}deg)`,
              opacity: clamp01(s * 2) * (1 - out),
            }}
          >
            {lines.map((l, j) => (
              <div key={j}>{l}</div>
            ))}
          </span>
        </div>
      );
    })}
  </>
);

const ITEMS = ['SILENT FEET', 'GRIPPING TRUNK', 'COOLING SKIN', 'WATER FINDER'];
const Checklist: React.FC<{t: number; f: number}> = ({t, f}) => {
  const vis = prog(t, all.ticks[0] - 0.3, all.ticks[0] + 0.2, easeOut) * (1 - prog(t, q.ask - 0.35, q.ask, easeIn));
  if (vis <= 0) return null;
  return (
    <div style={{position: 'absolute', top: 170, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: vis}}>
      <div style={{background: 'rgba(42,26,16,0.78)', border: `4px solid ${EC.goldHi}`, borderRadius: 28, padding: '30px 44px', display: 'flex', flexDirection: 'column', gap: 20}}>
        {ITEMS.map((it, i) => {
          const k = sp(f, all.ticks[i], {damping: 10, stiffness: 220, mass: 0.7}, EFPS);
          return (
            <div key={it} style={{display: 'flex', alignItems: 'center', gap: 22, fontFamily: EF.sans, fontWeight: 900, fontSize: 56, color: k > 0.5 ? '#fff' : 'rgba(255,255,255,0.45)'}}>
              <svg width={58} height={58} viewBox="0 0 34 34">
                <rect x={2} y={2} width={30} height={30} rx={7} fill={k > 0.5 ? EC.goldHi : 'none'} stroke={EC.goldHi} strokeWidth={3} />
                <path d="M 8 18 L 14 24 L 26 10" fill="none" stroke={EC.ink} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp01(k)} />
              </svg>
              {it}
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Vibration rings under the foot while "those feet listen". */
const Ripples: React.FC<{t: number}> = ({t}) => {
  const vis = prog(t, r1.listen, r1.listen + 0.6, easeOut) * (1 - prog(t, shots[2] - 0.3, shots[2], easeIn));
  if (vis <= 0) return null;
  return (
    <svg width={1080} height={1920} style={{position: 'absolute'}}>
      {[0, 1, 2, 3].map((i) => {
        const ph = (t * 0.7 + i / 4) % 1;
        return <ellipse key={i} cx={560} cy={1640} rx={120 + ph * 520} ry={26 + ph * 90} fill="none" stroke="#7FE0FF" strokeWidth={8 * (1 - ph) + 2} opacity={vis * (1 - ph)} />;
      })}
    </svg>
  );
};

const CHUNKS = (() => {
  const out: {words: typeof WORDS; start: number; end: number}[] = [];
  let cur: typeof WORDS = [];
  WORDS.forEach((w, i) => {
    cur.push(w);
    const next = WORDS[i + 1];
    if (/[.,:?!"]$/.test(w.text) || cur.length >= 3 || !next || next.start - w.end > 0.35) {
      out.push({words: cur, start: cur[0].start - 0.08, end: next ? next.start - 0.08 : w.end + 0.6});
      cur = [];
    }
  });
  return out;
})();

const Captions: React.FC<{t: number}> = ({t}) => {
  if (t > fin.ayah - 0.1) return null;
  const c = CHUNKS.find((x) => t >= x.start && t < x.end);
  if (!c) return null;
  const k = prog(t, c.start, c.start + 0.16, easeOut);
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: 1500, textAlign: 'center', fontFamily: EF.sans, fontWeight: 900, fontSize: 84, lineHeight: 1.08, color: '#fff', ...outline(14), filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.4))', transform: `scale(${lerp(0.92, 1, k)})`, opacity: k}}>
      {c.words.map((w, i) => (
        <span key={i} style={{color: t >= w.start - 0.03 && t < w.end + 0.08 ? EC.goldHi : '#fff', marginRight: 22}}>
          {w.text.replace(/["]/g, '').replace(/^tons/, 'tonnes')}
        </span>
      ))}
    </div>
  );
};

/** Opening: the surah named after the elephant. */
const OpenTitle: React.FC<{t: number}> = ({t}) => {
  const a = prog(t, open.title, open.title + 0.7, easeOut) * (1 - prog(t, open.cut - 0.5, open.cut - 0.1, easeIn));
  if (a <= 0) return null;
  const m = prog(t, open.meaning, open.meaning + 0.6, easeOut);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center', direction: 'rtl', fontFamily: EF.arabic, fontWeight: 700, fontSize: 170, lineHeight: 1.5, color: EC.goldHi, opacity: a, transform: `translateY(${(1 - a) * 30}px)`, ...outline(10), filter: 'drop-shadow(0 6px 20px rgba(0,0,0,0.45))'}}>
        سُورَةُ ٱلْفِيل
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 470, textAlign: 'center', opacity: m * a, transform: `translateY(${(1 - m) * 20}px)`}}>
        <div style={{fontFamily: EF.sans, fontWeight: 900, fontSize: 78, color: '#fff', ...outline(12)}}>THE ELEPHANT</div>
        <div style={{display: 'inline-block', marginTop: 16, padding: '10px 26px', borderRadius: 40, background: 'rgba(20,12,6,0.82)', border: `3px solid ${EC.goldHi}`, fontFamily: EF.mono, fontWeight: 600, fontSize: 32, letterSpacing: '0.24em', color: EC.goldHi}}>QURAN · CHAPTER 105</div>
      </div>
    </AbsoluteFill>
  );
};

const Finale: React.FC<{t: number}> = ({t}) => {
  const a = prog(t, fin.ayah - 0.2, fin.ayah + 1.4, easeOut);
  if (a <= 0) return null;
  const l1 = prog(t, fin.ayah + 0.1, fin.ayah + 1.1, easeOut);
  const l2 = prog(t, fin.line2, fin.line2 + 1, easeOut);
  const cite = prog(t, fin.cite, fin.cite + 0.8, easeOut);
  const sub = prog(t, fin.subhan, fin.subhan + 1.2, easeOut);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 540 - 480, top: 520 - 480, opacity: 0.3 * a}}>
        <Rosette k={a} t={t} size={960} />
      </div>
      <div style={{position: 'absolute', left: 50, right: 50, top: 330, textAlign: 'center', direction: 'rtl'}}>
        <div style={{fontFamily: EF.arabic, fontWeight: 700, fontSize: 96, lineHeight: 1.6, color: EC.goldHi, opacity: a, transform: `translateY(${(1 - a) * 30}px)`, ...outline(8), filter: 'drop-shadow(0 6px 20px rgba(0,0,0,0.45))'}}>
          هَٰذَا خَلْقُ ٱللَّهِ فَأَرُونِى مَاذَا خَلَقَ ٱلَّذِينَ مِن دُونِهِۦ
        </div>
      </div>
      <div style={{position: 'absolute', left: 80, right: 80, top: 730, textAlign: 'center', fontFamily: EF.serif, fontSize: 76, lineHeight: 1.12, color: '#fff', textShadow: '0 4px 22px rgba(0,0,0,0.6)'}}>
        <div style={{opacity: l1, transform: `translateY(${(1 - l1) * 24}px)`}}>
          “This is the creation of <span style={{fontStyle: 'italic', color: EC.goldHi}}>Allah</span>.
        </div>
        <div style={{opacity: l2, transform: `translateY(${(1 - l2) * 24}px)`, marginTop: 10}}>So show Me what those besides Him have created.”</div>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1050, textAlign: 'center', fontFamily: EF.mono, fontWeight: 600, fontSize: 34, letterSpacing: '0.3em', color: EC.goldHi, textShadow: '0 2px 12px rgba(0,0,0,0.6)', opacity: cite}}>
        SURAH LUQMAN · 31:11
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 1400, textAlign: 'center', fontFamily: EF.serif, fontStyle: 'italic', fontSize: 140, color: EC.goldHi, ...outline(8), filter: 'drop-shadow(0 6px 20px rgba(0,0,0,0.5))', opacity: sub, transform: `translateY(${(1 - sub) * 20}px)`}}>
        SubhanAllah
      </div>
    </AbsoluteFill>
  );
};

export const ElephantVideo: React.FC = () => {
  useElephantFonts();
  const f = useCurrentFrame();
  const t = f / EFPS;
  const dusk = prog(t, fin.ayah - 0.4, fin.ayah + 1.2, easeInOut);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Shots t={t} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0) 26%, rgba(0,0,0,0) 70%, rgba(0,0,0,0.3) 100%)'}} />
      <AbsoluteFill style={{background: `rgba(0,0,0,${0.22 * dusk})`}} />
      <Ripples t={t} />
      <RulePill t={t} />
      <Stamps t={t} f={f} />
      <OpenTitle t={t} />
      <Checklist t={t} f={f} />
      <Finale t={t} />
      <Captions t={t} />
      <Grain frame={f} opacity={0.05} />
    </AbsoluteFill>
  );
};
