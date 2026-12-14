import React from 'react';
import {AbsoluteFill} from 'remotion';
import {clamp01, easeIn, easeInOut, easeOut, lerp, prog, rand} from '../lib';
import {lin, R, RF, RH, RW, rsp, Scene, Timeline} from './theme';

type VP = {s: Scene; t: number; frame: number; tl: Timeline};
const CX = RW / 2;

const flick = (t: number, seed = 0) =>
  0.86 + 0.08 * Math.sin(t * 13 + seed) * Math.sin(t * 7.3 + seed * 2) + 0.06 * Math.sin(t * 23 + seed);

/** A glowing coal: the persistent "ember" that opens and closes the piece. */
export const Ember: React.FC<{x: number; y: number; r: number; t: number; power?: number}> = ({x, y, r, t, power = 1}) => {
  const f = flick(t) * power;
  return (
    <svg width={RW} height={RH} style={{position: 'absolute', inset: 0}}>
      <defs>
        <radialGradient id={`emb-${Math.round(x)}-${Math.round(y)}`}>
          <stop offset="0" stopColor="#FFF4DC" />
          <stop offset="0.25" stopColor={R.emberHi} />
          <stop offset="0.55" stopColor={R.ember} stopOpacity={0.55} />
          <stop offset="1" stopColor={R.ember} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={r * 9 * f} fill={`url(#emb-${Math.round(x)}-${Math.round(y)})`} opacity={0.5 * power} />
      <circle cx={x} cy={y} r={r * 3 * f} fill={`url(#emb-${Math.round(x)}-${Math.round(y)})`} opacity={0.9 * power} />
      <circle cx={x} cy={y} r={r * f} fill="#FFF1D6" opacity={Math.min(1, power)} />
    </svg>
  );
};

const FLAME = 'M0,-110 C26,-64 58,-24 50,18 C43,54 20,72 0,72 C-20,72 -43,54 -50,18 C-58,-24 -26,-64 0,-110 Z';

const Flame: React.FC<{x: number; y: number; size: number; t: number; seed?: number; hot?: number; id: string}> = ({
  x, y, size, t, seed = 0, hot = 0, id,
}) => {
  const f = flick(t, seed);
  return (
    <g transform={`translate(${x} ${y}) scale(${(size / 180) * (0.96 + 0.04 * f)} ${(size / 180) * f}) skewX(${Math.sin(t * 5 + seed) * 4})`}>
      <defs>
        <radialGradient id={id} cx="0.5" cy="0.72" r="0.7">
          <stop offset="0" stopColor="#FFFBEF" />
          <stop offset="0.35" stopColor={hot > 0.5 ? '#FFE6B0' : R.emberHi} />
          <stop offset="0.75" stopColor={R.ember} />
          <stop offset="1" stopColor={R.emberDeep} stopOpacity={0.2} />
        </radialGradient>
      </defs>
      <path d={FLAME} fill={`url(#${id})`} />
    </g>
  );
};

// ── 1. hook: a single coal, then two sandals of fire ─────────────────────────
const EmberScene: React.FC<VP> = ({s, t, frame}) => {
  const sand = rsp(frame, s.marks.sandals, {damping: 15, stiffness: 140, mass: 0.9});
  const boil = prog(t, s.marks.boil, s.marks.boil + 1.2, easeOut);
  const cy = 700 - 80 * sand;
  return (
    <AbsoluteFill>
      <Ember x={CX} y={cy} r={26 + 6 * boil} t={t} power={0.9 + 0.5 * boil} />
      {[0, 1, 2].map((i) => {
        const k = ((t - s.marks.boil) * 0.8 + i / 3) % 1;
        if (t < s.marks.boil) return null;
        return <div key={i} style={{position: 'absolute', left: CX - 60 - 160 * k, top: cy - 60 - 160 * k, width: 120 + 320 * k, height: 120 + 320 * k, borderRadius: '50%', border: `2px solid ${R.emberHi}`, opacity: (1 - k) * 0.5 * boil}} />;
      })}
      <svg width={RW} height={RH} style={{position: 'absolute', inset: 0, opacity: sand}}>
        <defs>
          <linearGradient id="sandal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={R.emberHi} />
            <stop offset="1" stopColor={R.emberDeep} />
          </linearGradient>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>
        {[-1, 1].map((d) => (
          <g key={d} transform={`translate(${CX + d * 86} ${980 + (1 - sand) * 60}) rotate(${d * 7})`}>
            <rect x={-46} y={-118} width={92} height={236} rx={46} fill={R.ember} filter="url(#glow)" opacity={0.7 * flick(t, d)} />
            <rect x={-40} y={-112} width={80} height={224} rx={40} fill="url(#sandal)" />
            <path d="M-40,-30 Q0,-70 40,-30" stroke="#FFF1D6" strokeWidth={10} fill="none" strokeLinecap="round" />
          </g>
        ))}
      </svg>
    </AbsoluteFill>
  );
};

// ── 2. one part of seventy ──────────────────────────────────────────────────
const Flame70: React.FC<VP> = ({s, t}) => {
  const grid = prog(t, s.marks.seventy - 0.3, s.marks.seventy + 0.4, easeInOut);
  const hot = prog(t, s.marks.others, s.marks.others + 1.2, easeOut);
  const cols = 10;
  const cell = 82;
  const gx = CX - (cols * cell) / 2 + cell / 2;
  const gy = 520;
  return (
    <AbsoluteFill>
      <svg width={RW} height={RH} style={{position: 'absolute', inset: 0}}>
        <g opacity={1 - grid}>
          <Flame x={CX} y={760} size={360} t={t} id="big" />
          <rect x={CX - 18} y={826} width={36} height={180} rx={6} fill={R.ash} opacity={0.85} />
        </g>
        {Array.from({length: 70}, (_, i) => {
          const c = i % cols;
          const r = Math.floor(i / cols);
          const k = prog(t, s.marks.seventy - 0.2 + i * 0.012, s.marks.seventy + 0.2 + i * 0.012, easeOut);
          if (k <= 0) return null;
          const ours = i === 0;
          const size = 64 * (ours ? 1 : 1 + 0.18 * hot);
          return (
            <g key={i} opacity={k * (ours ? 1 : 0.55 + 0.45 * hot)}>
              <Flame x={gx + c * cell} y={gy + r * 92} size={size} t={t} seed={i * 1.7} hot={ours ? 0 : hot} id={`f${i}`} />
            </g>
          );
        })}
        {grid > 0.5 && (
          <g opacity={grid}>
            <rect x={gx - cell / 2 + 2} y={gy - 50} width={cell - 4} height={90} rx={12} fill="none" stroke={R.ash} strokeWidth={3} />
          </g>
        )}
      </svg>
      <div style={{position: 'absolute', top: 1170, width: RW, textAlign: 'center', fontFamily: RF.mono, fontSize: 28, letterSpacing: '0.18em', color: R.ashDim, opacity: grid}}>
        OURS = 1 OF 70
      </div>
    </AbsoluteFill>
  );
};

// ── 3. seventy thousand reins ───────────────────────────────────────────────
const Reins: React.FC<VP> = ({s, t}) => {
  const draw = prog(t, s.marks.reins - 0.6, s.marks.reins + 1.4, easeOut);
  const drag = lin(t, s.start, s.end + 0.4);
  const ang = prog(t, s.marks.angels, s.marks.angels + 0.9, easeOut);
  const n = 84;
  const topY = 560 + 50 * drag;
  return (
    <AbsoluteFill>
      <svg width={RW} height={RH} style={{position: 'absolute', inset: 0}}>
        <defs>
          <radialGradient id="mass" cx="0.5" cy="0.9" r="0.8">
            <stop offset="0" stopColor={R.ember} />
            <stop offset="0.35" stopColor={R.emberDeep} />
            <stop offset="1" stopColor="#120503" />
          </radialGradient>
        </defs>
        {Array.from({length: n}, (_, i) => {
          const u = i / (n - 1);
          const x0 = lerp(300, 780, u);
          const x1 = lerp(-260, RW + 260, u) + Math.sin(i * 3.1) * 30;
          const k = clamp01(draw * 1.4 - rand(i) * 0.4);
          const sway = Math.sin(t * 1.3 + i * 0.4) * 6;
          return (
            <line key={i} x1={x0} y1={topY} x2={lerp(x0, x1, k) + sway} y2={lerp(topY, 1200, k)}
              stroke={i % 5 === 0 ? R.emberHi : R.ash} strokeOpacity={0.22 + 0.25 * rand(i + 4)} strokeWidth={1.6} />
          );
        })}
        <g transform={`translate(${CX} ${topY}) scale(${1 + 0.08 * drag})`}>
          <ellipse cx={0} cy={-90} rx={330} ry={150} fill="url(#mass)" />
          <ellipse cx={0} cy={-90} rx={330} ry={150} fill="none" stroke={R.emberHi} strokeOpacity={0.5 * flick(t)} strokeWidth={3} />
        </g>
      </svg>
      <div style={{position: 'absolute', top: 1110, left: 250, width: 580, padding: '14px 0', borderRadius: 16, background: 'rgba(9,6,5,0.82)', textAlign: 'center', fontFamily: RF.mono, opacity: ang, transform: `translateY(${(1 - ang) * 16}px)`}}>
        <div style={{fontSize: 40, color: R.ash, letterSpacing: '0.04em'}}>70,000 × 70,000</div>
        <div style={{fontSize: 27, color: R.emberHi, letterSpacing: '0.12em', marginTop: 6}}>= 4,900,000,000 ANGELS</div>
      </div>
    </AbsoluteFill>
  );
};

// ── 4. a stone falling for seventy years ────────────────────────────────────
const Stone: React.FC<VP> = ({s, t}) => {
  const drop = prog(t, s.marks.drop, s.marks.drop + 0.7, easeIn);
  const land = prog(t, s.marks.bottom, s.marks.bottom + 0.25, easeOut);
  const fall = Math.max(0, t - s.marks.drop) * 1400 * (1 - land * 0.98);
  const yrs = 1 + Math.floor(69 * prog(t, s.marks.years - 0.4, s.marks.bottom, (x) => x * x * (3 - 2 * x)));
  const stoneY = lerp(470, 720, drop);
  const wall = (side: number) => {
    const pts: string[] = [];
    for (let i = -2; i < 26; i++) {
      const seg = Math.floor(fall / 90);
      const yy = i * 90 - (fall % 90);
      const x = (side < 0 ? 210 : 870) + side * (rand(i + seg + (side > 0 ? 400 : 0)) * 60);
      pts.push(`${x},${yy}`);
    }
    return pts.join(' ');
  };
  return (
    <AbsoluteFill>
      <svg width={RW} height={RH} style={{position: 'absolute', inset: 0, WebkitMaskImage: 'linear-gradient(180deg, transparent 21%, #000 27%, #000 58%, transparent 66%)'}}>
        <defs>
          <linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity={0} />
            <stop offset="1" stopColor={R.ember} stopOpacity={0.18} />
          </linearGradient>
        </defs>
        <rect x={210} y={0} width={660} height={RH} fill="url(#shaft)" />
        {[-1, 1].map((d) => (
          <polyline key={d} points={wall(d)} fill="none" stroke={R.ash} strokeOpacity={0.35} strokeWidth={3} />
        ))}
        {Array.from({length: 14}, (_, i) => {
          const yy = ((i * 160 - fall * 1.6) % (RH + 160) + RH + 160) % (RH + 160) - 80;
          return <line key={i} x1={CX + (rand(i) - 0.5) * 300} y1={yy} x2={CX + (rand(i) - 0.5) * 300} y2={yy + 70} stroke={R.ash} strokeOpacity={0.12 * drop * (1 - land)} strokeWidth={2} />;
        })}
        <g transform={`translate(${CX} ${stoneY})`}>
          <line x1={0} y1={-20} x2={0} y2={-20 - 260 * drop * (1 - land)} stroke={R.emberHi} strokeOpacity={0.35} strokeWidth={26} strokeLinecap="round" />
          <polygon points="-34,-10 -14,-34 22,-30 38,0 26,30 -10,36 -36,16" fill="#3A2A22" stroke={R.emberHi} strokeWidth={3} />
        </g>
        <circle cx={CX} cy={stoneY} r={40 + 400 * land} fill="none" stroke={R.emberHi} strokeOpacity={0.6 * (1 - land) * (land > 0 ? 1 : 0)} strokeWidth={4} />
      </svg>
      <div style={{position: 'absolute', top: 1010, width: RW, textAlign: 'center', fontFamily: RF.mono, fontWeight: 600, opacity: prog(t, s.marks.years - 0.6, s.marks.years, easeOut)}}>
        <div style={{fontSize: 22, letterSpacing: '0.3em', color: R.ashDim}}>STILL FALLING · YEAR</div>
        <div style={{fontSize: 118, color: yrs === 70 ? R.emberHi : R.ash, lineHeight: 1.1}}>{String(yrs).padStart(2, '0')}</div>
      </div>
    </AbsoluteFill>
  );
};

// ── 5–6. the enlarged body ──────────────────────────────────────────────────
const FIGURE =
  'M-34,-160 Q0,-174 34,-160 L50,-62 L37,-58 L29,-122 L25,-46 L30,0 L11,0 L3,-62 L-3,-62 L-11,0 L-30,0 L-25,-46 L-29,-122 L-37,-58 L-50,-62 Z';

const Figure: React.FC<{x: number; ground: number; scale: number; stroke?: string; sw?: number; fill?: string; dash?: number; id?: string}> = ({
  x, ground, scale, stroke = 'none', sw = 0, fill = '#2A1A14', dash, id,
}) => (
  <g transform={`translate(${x} ${ground}) scale(${scale})`}>
    <circle cx={0} cy={-192} r={22} fill={fill} stroke={stroke} strokeWidth={sw / scale} pathLength={1}
      strokeDasharray={dash === undefined ? undefined : `${dash} 1`} />
    <path id={id} d={FIGURE} fill={fill} stroke={stroke} strokeWidth={sw / scale} strokeLinejoin="round" pathLength={1}
      strokeDasharray={dash === undefined ? undefined : `${dash} 1`} />
  </g>
);

const MOUNTAIN = 'M-260,0 L-170,-150 L-110,-110 L-30,-300 L40,-210 L110,-260 L260,0 Z';
const MOLAR = 'M-170,-300 Q-200,-300 -200,-240 Q-200,-130 -150,-90 L-120,0 L-50,-80 L50,-80 L120,0 L150,-90 Q200,-130 200,-240 Q200,-300 170,-300 Q100,-320 0,-280 Q-100,-320 -170,-300 Z';

const Body: React.FC<VP> = ({s, t, frame}) => {
  const grow = rsp(frame, s.marks.grow, {damping: 18, stiffness: 60, mass: 1.2});
  const mt = rsp(frame, s.marks.uhud - 0.3, {damping: 16, stiffness: 120, mass: 1});
  const molar = prog(t, s.marks.uhud + 0.3, s.marks.uhud + 1.3, easeOut);
  const skin = prog(t, s.marks.skin, s.marks.skin + 0.9, easeOut);
  const ground = 1150;
  const sc = lerp(0.9, 2.5, grow);
  return (
    <AbsoluteFill>
      <svg width={RW} height={RH} style={{position: 'absolute', inset: 0}}>
        <line x1={60} y1={ground} x2={RW - 60} y2={ground} stroke={R.ash} strokeOpacity={0.25} strokeWidth={2} />
        <g transform={`translate(780 ${ground + (1 - mt) * 340})`} opacity={mt}>
          <path d={MOUNTAIN} fill="#1E1410" stroke={R.ash} strokeOpacity={0.5} strokeWidth={2} />
          <path d={MOLAR} fill="none" stroke={R.emberHi} strokeWidth={4} pathLength={1} strokeDasharray={`${molar} 1`} transform="translate(0 -10) scale(0.95)" />
        </g>
        <Figure x={330} ground={ground} scale={sc} stroke={R.emberHi} sw={2 + 12 * skin} />
      </svg>
      <div style={{position: 'absolute', left: 640, top: 760 + (1 - mt) * 40, width: 300, textAlign: 'center', fontFamily: RF.mono, fontSize: 26, letterSpacing: '0.18em', color: R.ashDim, opacity: mt}}>
        MOUNT UḤUD
        <div style={{color: R.emberHi, opacity: molar, marginTop: 6}}>= ONE MOLAR</div>
      </div>
      <div style={{position: 'absolute', left: 60, top: 520, width: 540, textAlign: 'left', fontFamily: RF.mono, fontSize: 27, letterSpacing: '0.14em', color: R.emberHi, opacity: skin}}>
        SKIN ⟷ 3 DAYS&apos; JOURNEY THICK
      </div>
    </AbsoluteFill>
  );
};

const ArabicLine: React.FC<{text: string; k: number; top: number; size?: number; color?: string}> = ({text, k, top, size = 60, color = R.ash}) => (
  <div style={{position: 'absolute', top, width: RW, textAlign: 'center', direction: 'rtl', fontFamily: RF.arabic, fontSize: size, lineHeight: 1.6, color, opacity: k, transform: `translateY(${(1 - k) * 18}px)`, padding: '0 70px', boxSizing: 'border-box'}}>
    {text}
  </div>
);

const Skin: React.FC<VP> = ({s, t}) => {
  const burn = prog(t, s.marks.burn, s.marks.burn + 1.3, easeInOut);
  const renew = prog(t, s.marks.renew, s.marks.renew + 1.4, easeInOut);
  const ground = 1180;
  return (
    <AbsoluteFill>
      <ArabicLine text={s.arabic ?? ''} k={prog(t, s.start - 0.1, s.start + 0.8, easeOut)} top={420} size={56} />
      <svg width={RW} height={RH} style={{position: 'absolute', inset: 0}}>
        <defs>
          <filter id="burnglow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="8" />
          </filter>
        </defs>
        <Figure x={CX} ground={ground} scale={2.5} fill="#1E1410" />
        <g filter="url(#burnglow)" opacity={(1 - renew) * flick(t)}>
          <Figure x={CX} ground={ground} scale={2.5} fill="none" stroke={R.ember} sw={22} dash={burn} />
        </g>
        <Figure x={CX} ground={ground} scale={2.5} fill="none" stroke={R.emberHi} sw={5} dash={burn * (1 - renew)} />
        <Figure x={CX} ground={ground} scale={2.5} fill="none" stroke={R.ash} sw={4} dash={renew} />
      </svg>
    </AbsoluteFill>
  );
};

// ── 7. food and drink ──────────────────────────────────────────────────────
type Seg = {x1: number; y1: number; x2: number; y2: number; d: number; tip: boolean};
const TREE: Seg[] = (() => {
  const out: Seg[] = [];
  const grow = (x: number, y: number, ang: number, len: number, d: number, seed: number) => {
    const x2 = x + Math.cos(ang) * len;
    const y2 = y + Math.sin(ang) * len;
    out.push({x1: x, y1: y, x2, y2, d, tip: d === 5});
    if (d === 5) return;
    const spread = 0.42 + rand(seed) * 0.25;
    grow(x2, y2, ang - spread, len * (0.68 + rand(seed + 1) * 0.12), d + 1, seed * 2 + 1);
    grow(x2, y2, ang + spread, len * (0.68 + rand(seed + 2) * 0.12), d + 1, seed * 2 + 2);
  };
  grow(CX, 1160, -Math.PI / 2, 230, 0, 1);
  return out;
})();

const Food: React.FC<VP> = ({s, t}) => {
  const g = prog(t, s.start + 0.1, s.marks.tree + 1.6, easeOut);
  const drink = prog(t, s.marks.drink - 0.2, s.marks.drink + 0.6, easeInOut);
  const surf = 930;
  return (
    <AbsoluteFill>
      <ArabicLine text={s.arabic ?? ''} k={prog(t, s.start, s.start + 0.8, easeOut) * (1 - drink)} top={420} size={56} />
      <ArabicLine text={s.arabic2 ?? ''} k={drink} top={420} size={56} />
      <svg width={RW} height={RH} style={{position: 'absolute', inset: 0}}>
        <g opacity={1 - drink}>
          {TREE.map((b, i) => {
            const k = clamp01(g * 6 - b.d);
            if (k <= 0) return null;
            return <line key={i} x1={b.x1} y1={b.y1} x2={lerp(b.x1, b.x2, k)} y2={lerp(b.y1, b.y2, k)} stroke="#2E1E17" strokeWidth={Math.max(2, 26 - b.d * 5)} strokeLinecap="round" />;
          })}
          {TREE.filter((b) => b.tip).map((b, i) => {
            const k = clamp01(g * 6 - 5.4 - rand(i) * 0.5);
            return k > 0 ? (
              <g key={i}>
                <circle cx={b.x2} cy={b.y2 + 14} r={13 * k} fill="#170A06" stroke={R.ember} strokeOpacity={0.7 * flick(t, i)} strokeWidth={2.5} />
              </g>
            ) : null;
          })}
        </g>
        <g opacity={drink}>
          <defs>
            <linearGradient id="liq" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={R.ember} stopOpacity={0.55} />
              <stop offset="1" stopColor="#1A0603" stopOpacity={1} />
            </linearGradient>
          </defs>
          <path
            d={`M60,${surf} ${Array.from({length: 25}, (_, i) => {
              const x = 60 + i * 40;
              return `L${x},${surf + Math.sin(t * 6 + i * 0.9) * 9 + Math.sin(t * 11 + i * 2.3) * 5}`;
            }).join(' ')} L1020,1200 L60,1200 Z`}
            fill="url(#liq)"
          />
          {Array.from({length: 26}, (_, i) => {
            const period = 0.8 + rand(i) * 0.9;
            const ph = ((t + rand(i + 9) * period) % period) / period;
            const x = 90 + rand(i + 3) * 900;
            const y = lerp(1190, surf + 6, ph);
            const r = 5 + 14 * ph * rand(i + 5);
            return <circle key={i} cx={x} cy={y} r={r} fill="none" stroke={R.emberHi} strokeOpacity={0.6 * (1 - ph * 0.6)} strokeWidth={2} />;
          })}
          {Array.from({length: 7}, (_, i) => {
            const ph = ((t * 0.35 + i / 7) % 1);
            const x = 150 + i * 130 + Math.sin(t + i) * 20;
            return <path key={i} d={`M${x},${surf - 10 - 260 * ph} q20,-40 0,-80 q-20,-40 0,-80`} stroke={R.ash} strokeOpacity={0.18 * Math.sin(ph * Math.PI)} strokeWidth={8} fill="none" strokeLinecap="round" />;
          })}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

// ── 8. weak reports: drawn as dashed ghosts, never as solid fact ────────────
const Stamp: React.FC<{text: string; sub: string; color: string; k: number; x: number; y: number; rot: number; size?: number}> = ({
  text, sub, color, k, x, y, rot, size = 40,
}) => (
  <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${lerp(1.7, 1, k)})`, opacity: clamp01(k * 1.5), border: `5px solid ${color}`, borderRadius: 14, padding: '10px 26px', textAlign: 'center', color, fontFamily: RF.mono, fontWeight: 600, background: 'rgba(9,6,5,0.55)'}}>
    <div style={{fontSize: size, letterSpacing: '0.12em'}}>{text}</div>
    <div style={{fontSize: size * 0.48, letterSpacing: '0.2em', opacity: 0.85}}>{sub}</div>
  </div>
);

const Weak: React.FC<VP> = ({s, t, frame}) => {
  const m = prog(t, s.marks.mountain - 0.4, s.marks.mountain + 1, easeOut);
  const snake = prog(t, s.marks.snakes, s.marks.snakes + 1.2, easeOut);
  const stamp = rsp(frame, s.start + 0.5, {damping: 11, stiffness: 220, mass: 0.7});
  const pulse = 1 + 0.06 * Math.sin(Math.PI * clamp01((t - s.marks.weak) / 0.5));
  // a climber: up the slope, then the fall, again and again
  const cyc = Math.max(0, t - s.marks.mountain - 0.6) % 3.2;
  const up = clamp01(cyc / 2.4);
  const down = clamp01((cyc - 2.4) / 0.8);
  const px = lerp(lerp(330, 540, up), 760, easeIn(down));
  const py = lerp(lerp(1100, 640, up), 1100, easeIn(down));
  return (
    <AbsoluteFill style={{filter: 'saturate(0.7)'}}>
      <svg width={RW} height={RH} style={{position: 'absolute', inset: 0}}>
        <path d="M200,1100 L540,620 L880,1100" fill="rgba(232,178,58,0.05)" stroke={R.weak} strokeWidth={4} strokeDasharray="18 14" pathLength={1000}
          strokeDashoffset={(1 - m) * 1000} opacity={0.85} />
        {m > 0.6 && <circle cx={px} cy={py} r={9} fill={R.weak} opacity={0.9} />}
        <path
          d={`M80,1170 ${Array.from({length: 24}, (_, i) => `L${80 + i * 40 * snake},${1170 + Math.sin(t * 3 + i * 0.7) * 22}`).join(' ')}`}
          fill="none" stroke={R.weak} strokeWidth={8} strokeDasharray="14 12" strokeLinecap="round" opacity={0.75 * snake}
        />
      </svg>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${pulse})`, transformOrigin: '800px 500px'}}>
        <Stamp text="REPORTED ONLY" sub="WEAK CHAIN" color={R.weak} k={stamp} x={790} y={500} rot={-7} size={34} />
      </div>
    </AbsoluteFill>
  );
};

// ── 9. the myth bust: the one hard hit in the piece ─────────────────────────
const Myth: React.FC<VP> = ({s, t, frame}) => {
  const card = rsp(frame, s.start - 0.1, {damping: 16, stiffness: 140, mass: 0.9});
  const hit = rsp(frame, s.marks.stamp, {damping: 9, stiffness: 230, mass: 0.7});
  const struck = prog(t, s.marks.stamp + 0.15, s.marks.stamp + 0.6, easeOut);
  const shake = t > s.marks.stamp && t < s.marks.stamp + 0.3 ? Math.sin(t * 120) * 10 * (1 - (t - s.marks.stamp) / 0.3) : 0;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: 110, top: 520 + (1 - card) * 60, width: 860, opacity: card, transform: `translateX(${shake}px) rotate(-1.5deg)`}}>
        <div style={{filter: `grayscale(${struck})`, background: R.card, borderRadius: 34, padding: '34px 40px 40px', boxShadow: '0 30px 80px rgba(0,0,0,0.6)', border: `1px solid ${R.faint}`}}>
          <div style={{fontFamily: RF.sans, fontStyle: 'italic', fontSize: 30, color: R.muted, marginBottom: 18}}>↪ Forwarded many times</div>
          <div style={{fontFamily: RF.sans, fontSize: 42, lineHeight: 1.36, color: R.ash, opacity: 1 - 0.45 * struck}}>
            On the night of Miʿrāj the Prophet <span style={{fontFamily: RF.arabic}}>ﷺ</span> saw women in Hell hanging by their hair… <b>Send this to every sister!!</b>
          </div>
          <div style={{fontFamily: RF.sans, fontSize: 24, color: R.muted, marginTop: 18, textAlign: 'right'}}>9:41 PM ✓✓</div>
        </div>
        <svg width={860} height={460} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
          <line x1={40} y1={40} x2={40 + 780 * struck} y2={40 + 380 * struck} stroke={R.fabricated} strokeWidth={12} strokeLinecap="round" />
          <line x1={820} y1={40} x2={820 - 780 * clamp01(struck * 1.3 - 0.3)} y2={40 + 380 * clamp01(struck * 1.3 - 0.3)} stroke={R.fabricated} strokeWidth={12} strokeLinecap="round" opacity={struck > 0.23 ? 1 : 0} />
        </svg>
      </div>
      {t >= s.marks.stamp && <Stamp text="✕ FABRICATED" sub="MAWḌŪʿ · NO BASIS" color={R.fabricated} k={hit} x={CX} y={1040} rot={-8} size={54} />}
      <AbsoluteFill style={{background: R.fabricated, opacity: 0.18 * (1 - prog(t, s.marks.stamp, s.marks.stamp + 0.35, easeOut)) * (t >= s.marks.stamp ? 1 : 0), mixBlendMode: 'screen'}} />
    </AbsoluteFill>
  );
};

// ── 10–11. dawn, the hadith of protection, and the du'a ─────────────────────
const Beads: React.FC<{t: number; at: number[]; top: number}> = ({t, at, top}) => (
  <div style={{position: 'absolute', top, width: RW, display: 'flex', justifyContent: 'center', gap: 46}}>
    {at.map((a, i) => {
      const k = prog(t, a, a + 0.35, easeOut);
      return (
        <div key={i} style={{width: 34, height: 34, borderRadius: 17, border: `3px solid ${R.emberHi}`, background: k > 0 ? `rgba(255,179,92,${k})` : 'transparent', boxShadow: `0 0 ${30 * k}px ${R.emberHi}`, transform: `scale(${1 + 0.25 * Math.sin(Math.PI * k)})`}} />
      );
    })}
  </div>
);

const Dawn: React.FC<VP> = ({s, t}) => {
  const fade = prog(t, s.start, s.start + 3.5, easeInOut);
  const sun = prog(t, s.start, s.end + 1, easeOut);
  const three = s.marks.three;
  return (
    <AbsoluteFill>
      <Ember x={CX} y={lerp(700, 760, fade)} r={lerp(16, 8, fade)} t={t} power={1 - fade * 0.9} />
      <div style={{position: 'absolute', left: CX - 260, top: lerp(1250, 900, sun), width: 520, height: 520, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,220,170,0.85) 0%, rgba(233,160,107,0.35) 35%, rgba(233,160,107,0) 70%)', opacity: sun}} />
      <div style={{position: 'absolute', top: 560, width: RW, textAlign: 'center', fontFamily: RF.display, fontWeight: 600, fontStyle: 'italic', fontSize: 230, color: R.emberHi, opacity: prog(t, three - 0.2, three + 0.5, easeOut), transform: `scale(${0.9 + 0.1 * prog(t, three - 0.2, three + 0.6, easeOut)})`}}>3×</div>
      <Beads t={t} at={[three, three + 0.22, three + 0.44]} top={1100} />
    </AbsoluteFill>
  );
};

const Dua: React.FC<VP> = ({s, t, tl}) => {
  const a = prog(t, s.marks.dua - 0.5, s.marks.dua + 0.6, easeOut);
  const tr = prog(t, s.marks.dua + 0.6, s.marks.dua + 1.3, easeOut);
  const step = 1.3;
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', left: CX - 260, top: 900, width: 520, height: 520, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,220,170,0.85) 0%, rgba(233,160,107,0.35) 35%, rgba(233,160,107,0) 70%)'}} />
      <ArabicLine text={s.arabic ?? ''} k={a} top={560} size={104} color="#FFF4E2" />
      <div style={{position: 'absolute', top: 790, width: RW, textAlign: 'center', opacity: tr, transform: `translateY(${(1 - tr) * 14}px)`}}>
        <div style={{fontFamily: RF.display, fontStyle: 'italic', fontWeight: 600, fontSize: 58, color: R.ash}}>Allāhumma ajirnī min an-nār</div>
        <div style={{fontFamily: RF.sans, fontSize: 30, color: R.ashDim, marginTop: 12}}>O Allah, protect me from the Fire.</div>
      </div>
      <Beads t={t} at={[s.marks.dua + 0.4, s.marks.dua + 0.4 + step, s.marks.dua + 0.4 + step * 2].map((x) => Math.min(x, tl.duration - 1.2))} top={1070} />
    </AbsoluteFill>
  );
};

export const VISUALS: Record<string, React.FC<VP>> = {
  ember: EmberScene,
  flame70: Flame70,
  reins: Reins,
  stone: Stone,
  body: Body,
  skin: Skin,
  food: Food,
  weak: Weak,
  myth: Myth,
  dawn: Dawn,
  dua: Dua,
};
