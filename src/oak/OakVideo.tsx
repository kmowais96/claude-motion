import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {Grain} from '../components/primitives';
import {clamp01, easeIn, easeInOut, easeOut, lerp, prog, rand, sp} from '../lib';
import {OC, OF, OFPS, OTL, OWORDS} from './lib';

const {hook, main, urdu, rabb, fin, focus, hookCuts, cuts, stamps, chapters} = OTL;
const mood = OTL.mood as Record<string, string>;
const CLIPS = OTL.clips as Record<string, number>;
type Cut = (typeof cuts)[number];
const pad = (i: number) => String(i).padStart(2, '0');

const useOakFonts = () => {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => {
    Promise.all([
      document.fonts.load('italic 400 100px "Instrument Serif"'),
      document.fonts.load('400 100px "Instrument Serif"'),
      document.fonts.load('600 20px "JetBrains Mono"'),
      document.fonts.load('900 20px "Inter Variable"'),
      document.fonts.load('700 80px "Amiri"', 'سبحان الله'),
    ]).then(() => continueRender(h));
  }, [h]);
};

/** The talk's clip time at video time t (hook plays a later passage first). */
const clipTime = (t: number) => (t < hook.title ? hook.clip[0] + t : t - main);

/** Framings: 0 wide drift, 1 punch-in on the focus, 2 medium pan across, 3 extreme detail. */
const frame = (kind: number, k: number, fx: number, fy: number, dir: number) => {
  const ox = (0.5 - fx) * 100;
  const oy = (0.5 - fy) * 100;
  if (kind === 0) return {s: lerp(1.04, 1.16, k), x: dir * lerp(-1.5, 1.5, k), y: 0};
  if (kind === 1) return {s: lerp(1.42, 1.58, k), x: ox * 0.42 + dir * lerp(-1, 1, k), y: oy * 0.42};
  if (kind === 2) return {s: 1.24, x: ox * 0.2 + dir * lerp(-5, 5, k), y: oy * 0.2 + lerp(1, -1, k)};
  return {s: lerp(1.9, 2.05, k), x: ox * 0.5, y: oy * 0.5 + lerp(-0.6, 0.6, k)};
};

const Plate: React.FC<{c: Cut; next: number; t: number; enter: boolean; idx: number}> = ({c, next, t, enter, idx}) => {
  const [start, im, kind, inPt] = c;
  const k = clamp01((t - start) / (next - start));
  const [fx, fy] = focus[im - 1];
  const dir = idx % 2 ? -1 : 1;
  const clipLen = CLIPS[String(im)];
  // a video plate is softer than the stills, so it is never pushed past a medium framing
  const f = frame(clipLen ? Math.min(kind, 2) : kind, k, fx, fy, dir);
  const s = clipLen ? clamp01((f.s - 1.12) / 0.1) * 0.1 + 1.12 : f.s;
  // video plates lean toward the focus too, which keeps the clip's top edge (masthead, sky) trimmed
  const y = clipLen ? f.y + (0.5 - fy) * 30 : f.y;
  // a cut longer than its clip slows the clip down to fit instead of freezing on the last frame
  const len = next - start;
  const rate = clipLen && len > clipLen - 0.1 ? (clipLen - 0.1) / len : 1;
  const off = clipLen && rate === 1 ? (inPt as number) % Math.max(0.01, clipLen - len) : 0;
  // whip in from the side on a new illustration, hard cut inside one
  const w = enter ? 1 - prog(t, start, start + 0.22, easeOut) : 0;
  const style: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'cover',
    transform: `translate(${f.x + dir * w * 18}%, ${y}%) scale(${s})`,
    filter: w > 0.02 ? `blur(${w * 18}px)` : undefined,
  };
  return (
    <AbsoluteFill>
      {clipLen ? (
        // the Sequence makes the clip's time start at the cut, not at frame 0 of the film
        <Sequence from={Math.round(start * OFPS)} layout="none">
          <OffthreadVideo muted src={staticFile(`oak/clip${pad(im)}.mp4`)} startFrom={Math.round(off * OFPS)} playbackRate={rate} style={style} />
        </Sequence>
      ) : (
        <Img src={staticFile(`oak/shot${pad(im)}.jpg`)} style={style} />
      )}
    </AbsoluteFill>
  );
};

const Plates: React.FC<{t: number; list: Cut[]; end: number; offset: number}> = ({t, list, end, offset}) => {
  const i = list.findIndex((c, j) => t >= c[0] && (j + 1 >= list.length || t < list[j + 1][0]));
  if (i < 0) return null;
  const c = list[i];
  const next = i + 1 < list.length ? list[i + 1][0] : end;
  const enter = i === 0 || list[i - 1][1] !== c[1];
  const flash = enter && i > 0 ? 0.35 * (1 - prog(t, c[0], c[0] + 0.18, easeOut)) : 0;
  return (
    <>
      {/* the next cut's frame is mounted 1 s early, hidden, so video plates are decoded in time */}
      {i + 1 < list.length && CLIPS[String(list[i + 1][1])] && next - t < 1 ? (
        <AbsoluteFill style={{opacity: 0}}>
          <Plate c={list[i + 1]} next={i + 2 < list.length ? list[i + 2][0] : end} t={t} enter={false} idx={offset + i + 1} />
        </AbsoluteFill>
      ) : null}
      <Plate c={c} next={next} t={t} enter={enter} idx={offset + i} />
      {flash > 0 ? <AbsoluteFill style={{background: '#fff', opacity: flash}} /> : null}
    </>
  );
};

/** Atmosphere drawn over each illustration: the scene keeps moving between cuts. */
const Atmos: React.FC<{t: number; kind: string}> = ({t, kind}) => {
  const n = kind === 'storm' ? 140 : kind === 'snow' ? 110 : kind === 'leaves' ? 16 : kind === 'stars' ? 60 : 46;
  const items = Array.from({length: n}, (_, i) => {
    const r1 = rand(i + 1), r2 = rand(i + 101), r3 = rand(i + 211);
    if (kind === 'storm') {
      const y = ((r2 + t * (1.6 + r3)) % 1.2) - 0.1;
      const x = (r1 + y * 0.35) % 1;
      return <div key={i} style={{position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, width: 2, height: 70, background: 'rgba(210,225,240,0.45)', transform: 'rotate(20deg)'}} />;
    }
    if (kind === 'snow') {
      const y = ((r2 + t * (0.12 + r3 * 0.1)) % 1.1) - 0.05;
      const x = (r1 + Math.sin(t * 0.8 + i) * 0.02 - t * 0.04 * (0.5 + r3)) % 1;
      const z = 3 + r3 * 7;
      return <div key={i} style={{position: 'absolute', left: `${((x + 1) % 1) * 100}%`, top: `${y * 100}%`, width: z, height: z, borderRadius: z, background: 'rgba(255,255,255,0.85)', filter: `blur(${r3 > 0.7 ? 2 : 0}px)`}} />;
    }
    if (kind === 'leaves') {
      const y = ((r2 + t * (0.07 + r3 * 0.06)) % 1.2) - 0.1;
      const x = (r1 + Math.sin(t * 0.9 + i * 2) * 0.03) % 1;
      const z = 16 + r3 * 18;
      return <div key={i} style={{position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, width: z, height: z * 0.55, borderRadius: '60% 0', background: i % 3 ? '#7E9B3A' : '#B8862E', opacity: 0.85, transform: `rotate(${t * 90 * (r3 - 0.5) + i * 40}deg)`}} />;
    }
    if (kind === 'stars') {
      const a = 0.25 + 0.75 * Math.abs(Math.sin(t * (1 + r3 * 2) + i));
      return <div key={i} style={{position: 'absolute', left: `${r1 * 100}%`, top: `${r2 * 45}%`, width: 3, height: 3, borderRadius: 3, background: '#fff', opacity: a, boxShadow: '0 0 6px #fff'}} />;
    }
    if (kind === 'spray') {
      const ph = (t * (0.5 + r3 * 0.5) + r2) % 1;
      const x = r1 * 100 + ph * 6 * (r3 - 0.5);
      const y = 62 + r2 * 34 - Math.sin(ph * Math.PI) * 9;
      const z = 3 + r3 * 5;
      return <div key={i} style={{position: 'absolute', left: `${x}%`, top: `${y}%`, width: z, height: z, borderRadius: z, background: 'rgba(240,248,255,0.8)', opacity: Math.sin(ph * Math.PI)}} />;
    }
    // dust motes and sparkle: slow drift in the light
    const x = (r1 + Math.sin(t * 0.3 + i) * 0.03 + t * 0.006) % 1;
    const y = (r2 + Math.cos(t * 0.25 + i * 1.7) * 0.03 - t * 0.008 + 1) % 1;
    const z = kind === 'sparkle' ? 3 + r3 * 4 : 2 + r3 * 4;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.9 + i * 3));
    return <div key={i} style={{position: 'absolute', left: `${x * 100}%`, top: `${y * 100}%`, width: z, height: z, borderRadius: z, background: kind === 'sparkle' ? '#FFF6D8' : '#FFE2A0', opacity: a * 0.8, boxShadow: `0 0 ${z * 2}px ${kind === 'sparkle' ? '#FFF6D8' : '#FFCF70'}`}} />;
  });
  // lightning: two short flashes every ~4.5 s in storms
  const ph = (t % 4.5) / 4.5;
  const bolt = kind === 'storm' ? (ph < 0.02 ? 0.55 : ph > 0.035 && ph < 0.05 ? 0.35 : 0) : 0;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {items}
      {bolt ? <AbsoluteFill style={{background: '#DCE8FF', opacity: bolt, mixBlendMode: 'screen'}} /> : null}
    </AbsoluteFill>
  );
};

const CHUNKS = (() => {
  const out: {words: typeof OWORDS; start: number; end: number}[] = [];
  let cur: typeof OWORDS = [];
  OWORDS.forEach((w, i) => {
    cur.push(w);
    const next = OWORDS[i + 1];
    if (/[.?!,]$/.test(w.text) || cur.length >= 3 || !next || next.start - w.end > 0.4) {
      out.push({words: cur, start: cur[0].start - 0.06, end: next ? Math.min(next.start - 0.06, w.end + 0.9) : w.end + 0.5});
      cur = [];
    }
  });
  return out;
})();

const Captions: React.FC<{t: number; f: number}> = ({t, f}) => {
  const ct = clipTime(t);
  if (t >= hook.len && t < main) return null;
  if (t < hook.len && ct > hook.clip[1]) return null;
  const c = CHUNKS.find((x) => ct >= x.start && ct < x.end);
  if (!c) return null;
  const s = sp(f, t - (ct - c.start), {damping: 12, stiffness: 260, mass: 0.6}, OFPS);
  return (
    <div style={{position: 'absolute', left: 120, right: 120, bottom: 96, textAlign: 'center'}}>
      <span style={{display: 'inline-block', transform: `scale(${lerp(0.8, 1, s)})`, opacity: clamp01(s * 1.6), fontFamily: OF.sans, fontWeight: 900, fontSize: 70, lineHeight: 1.15, color: '#fff', WebkitTextStroke: `12px ${OC.ink}`, paintOrder: 'stroke fill', filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.5))'}}>
        {c.words.map((w, i) => {
          const on = ct >= w.start - 0.03 && ct < w.end + 0.08;
          return (
            <span key={i} style={{color: on ? OC.amber : '#fff', display: 'inline-block', transform: `scale(${on ? 1.08 : 1})`, margin: '0 12px'}}>
              {w.text}
            </span>
          );
        })}
      </span>
    </div>
  );
};

const Stamps: React.FC<{t: number; f: number}> = ({t, f}) => (
  <>
    {stamps.map(([a, text, kind], i) => {
      const start = a as number;
      const next = i + 1 < stamps.length ? (stamps[i + 1][0] as number) : Infinity;
      const end = Math.min(next - 0.15, start + (kind === 'hero' ? 2.4 : 1.8));
      if (t < start - 0.02 || t > end + 0.3) return null;
      const s = sp(f, start, {damping: kind === 'hero' ? 9 : 13, stiffness: 240, mass: 0.7}, OFPS);
      const out = prog(t, end, end + 0.25, easeIn);
      if (kind === 'tag') {
        return (
          <div key={i} style={{position: 'absolute', top: 120, left: 0, right: 0, textAlign: 'center', opacity: clamp01(s * 2) * (1 - out)}}>
            <span style={{display: 'inline-block', transform: `translateY(${(1 - s) * -30}px)`, fontFamily: OF.mono, fontWeight: 600, fontSize: 40, letterSpacing: '0.22em', color: OC.ink, background: OC.amber, padding: '12px 28px', borderRadius: 8, boxShadow: '0 8px 24px rgba(0,0,0,0.4)'}}>
              {text as string}
            </span>
          </div>
        );
      }
      const str = text as string;
      return (
        <div key={i} style={{position: 'absolute', top: 150, left: 80, right: 80, textAlign: 'center'}}>
          <span style={{display: 'inline-block', fontFamily: OF.sans, fontWeight: 900, fontSize: Math.min(150, 2200 / Math.max(8, str.length)), lineHeight: 1, letterSpacing: '-0.01em', color: OC.amber, WebkitTextStroke: `16px ${OC.ink}`, paintOrder: 'stroke fill', filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.45))', transform: `scale(${lerp(1.6, 1, s) * (1 - out * 0.12)}) rotate(${(1 - s) * -5}deg)`, opacity: clamp01(s * 2) * (1 - out)}}>
            {str}
          </span>
        </div>
      );
    })}
  </>
);

const Chapter: React.FC<{t: number}> = ({t}) => (
  <>
    {chapters.map(([a, n, name]) => {
      const start = a as number;
      const v = prog(t, start, start + 0.35, easeOut) * (1 - prog(t, start + 2.6, start + 2.95, easeIn));
      if (v <= 0) return null;
      return (
        <div key={n as string} style={{position: 'absolute', left: 70, top: 70, display: 'flex', alignItems: 'center', gap: 18, transform: `translateX(${(1 - v) * -60}px)`, opacity: v}}>
          <div style={{width: 70, height: 70, borderRadius: 14, background: OC.amber, color: OC.ink, fontFamily: OF.sans, fontWeight: 900, fontSize: 44, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{n as string}</div>
          <div style={{fontFamily: OF.mono, fontWeight: 600, fontSize: 34, letterSpacing: '0.24em', color: '#fff', textShadow: '0 2px 12px rgba(0,0,0,0.8)'}}>{name as string}</div>
        </div>
      );
    })}
  </>
);

/** Chapter progress along the top edge. */
const Progress: React.FC<{t: number}> = ({t}) => {
  if (t < main) return null;
  const span = fin.words - main;
  const k = clamp01((t - main) / span);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 8, background: 'rgba(0,0,0,0.35)'}}>
      <div style={{width: `${k * 100}%`, height: '100%', background: OC.amber}} />
      {chapters.slice(1).map(([a]) => (
        <div key={a as number} style={{position: 'absolute', top: 0, height: 8, width: 4, left: `${(((a as number) - main) / span) * 100}%`, background: OC.ink}} />
      ))}
    </div>
  );
};

const TitleSlam: React.FC<{t: number; f: number}> = ({t, f}) => {
  if (t < hook.title - 0.1 || t > main + 0.4) return null;
  const s = sp(f, hook.title, {damping: 10, stiffness: 200, mass: 0.8}, OFPS);
  const s2 = sp(f, hook.title + 0.45, {damping: 10, stiffness: 200, mass: 0.8}, OFPS);
  const out = prog(t, main - 0.15, main + 0.35, easeIn);
  return (
    <AbsoluteFill style={{background: OC.ink, alignItems: 'center', justifyContent: 'center', opacity: 1 - out}}>
      <div style={{textAlign: 'center'}}>
        <div style={{fontFamily: OF.sans, fontWeight: 900, fontSize: 190, lineHeight: 0.95, color: '#fff', transform: `scale(${lerp(2.2, 1, s)})`, opacity: clamp01(s * 2)}}>THE OAK</div>
        <div style={{fontFamily: OF.serif, fontStyle: 'italic', fontSize: 150, lineHeight: 1, color: OC.amber, transform: `scale(${lerp(2.2, 1, s2)})`, opacity: clamp01(s2 * 2)}}>and the Fly</div>
        <div style={{marginTop: 34, fontFamily: OF.mono, fontWeight: 600, fontSize: 26, letterSpacing: '0.3em', color: OC.creamDim, opacity: prog(t, hook.title + 0.9, hook.title + 1.4, easeOut)}}>SHAIKH MIRZA YAWAR BAIG · 10 LESSONS FROM MY LIFE</div>
      </div>
    </AbsoluteFill>
  );
};

/** "This is my Rabb." gets the whole screen. */
const Rabb: React.FC<{t: number; f: number}> = ({t, f}) => {
  const [a, b] = rabb;
  if (t < a - 0.05 || t > b + 0.4) return null;
  const s = sp(f, a, {damping: 14, stiffness: 120, mass: 1}, OFPS);
  const out = prog(t, b, b + 0.4, easeIn);
  return (
    <AbsoluteFill style={{background: `rgba(8,5,2,${0.7 * clamp01(s) * (1 - out)})`, alignItems: 'center', justifyContent: 'center'}}>
      <div style={{textAlign: 'center', opacity: clamp01(s) * (1 - out), transform: `scale(${lerp(0.85, 1, s)})`}}>
        <div style={{fontFamily: OF.serif, fontSize: 170, color: OC.cream, lineHeight: 1}}>
          This is my <span style={{fontStyle: 'italic', color: OC.amber}}>Rabb.</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const UrduTag: React.FC<{t: number}> = ({t}) => {
  const a = prog(t, urdu[0], urdu[0] + 0.3, easeOut) * (1 - prog(t, urdu[1] - 0.3, urdu[1], easeIn));
  if (a <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 110, textAlign: 'center', opacity: a}}>
      <span style={{fontFamily: OF.serif, fontStyle: 'italic', fontSize: 52, color: OC.cream, textShadow: '0 2px 10px rgba(0,0,0,0.9)'}}>( speaking in Urdu )</span>
    </div>
  );
};

const Finale: React.FC<{t: number}> = ({t}) => {
  const a = prog(t, fin.words, fin.words + 1.2, easeOut);
  if (a <= 0) return null;
  const ar = prog(t, fin.tasbih, fin.tasbih + 1.2, easeOut);
  const cr = prog(t, fin.credit, fin.credit + 1, easeOut);
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
      <AbsoluteFill style={{background: `rgba(10,7,4,${0.55 * a})`}} />
      <div style={{textAlign: 'center'}}>
        <div style={{fontFamily: OF.serif, fontSize: 104, lineHeight: 1.1, color: OC.cream, opacity: a, transform: `translateY(${(1 - a) * 20}px)`}}>
          Recognise <span style={{fontStyle: 'italic', color: OC.amber}}>Allah</span> in His creation.
        </div>
        <div style={{direction: 'rtl', marginTop: 44, fontFamily: OF.arabic, fontWeight: 700, fontSize: 110, lineHeight: 1.5, color: OC.amber, opacity: ar, transform: `translateY(${(1 - ar) * 16}px)`}}>
          سُبْحَانَ ٱللَّٰهِ
        </div>
        <div style={{marginTop: 40, opacity: cr, fontFamily: OF.mono, fontWeight: 600, fontSize: 26, letterSpacing: '0.3em', color: OC.creamDim}}>
          SHAIKH MIRZA YAWAR BAIG · 10 LESSONS FROM MY LIFE
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Camera punch on every hero stamp, shake in storms. */
const camera = (t: number, f: number, im: number) => {
  let punch = 0;
  for (const [a, , kind] of stamps) {
    if (kind !== 'hero') continue;
    const d = t - (a as number);
    if (d >= 0 && d < 0.5) punch = Math.max(punch, Math.exp(-d * 9));
  }
  const storm = mood[String(im)] === 'storm' ? 1 : 0;
  const sx = storm * (Math.sin(f * 0.9) * 5 + Math.sin(f * 2.3) * 3);
  const sy = storm * (Math.cos(f * 1.1) * 4 + Math.sin(f * 1.9) * 2);
  return `translate(${sx}px, ${sy}px) scale(${1 + punch * 0.06})`;
};

export const OakVideo: React.FC = () => {
  useOakFonts();
  const f = useCurrentFrame();
  const t = f / OFPS;
  const inHook = t < hook.title;
  const list = (inHook ? hookCuts : cuts) as Cut[];
  const cur = [...list].reverse().find((c) => t >= c[0]);
  const im = cur ? cur[1] : 1;
  const out = prog(t, fin.fade, OTL.duration, easeIn);
  return (
    <AbsoluteFill style={{background: OC.ink}}>
      <AbsoluteFill style={{transform: camera(t, f, im)}}>
        <Plates t={t} list={list} end={inHook ? hook.title : OTL.duration} offset={inHook ? 0 : 1000} />
        <Atmos t={t} kind={mood[String(im)] ?? 'dust'} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.4) 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 66%, rgba(0,0,0,0.5) 100%)'}} />
      <Stamps t={t} f={f} />
      <Chapter t={t} />
      <Progress t={t} />
      <UrduTag t={t} />
      <Rabb t={t} f={f} />
      {t < fin.words ? <Captions t={t} f={f} /> : null}
      <TitleSlam t={t} f={f} />
      <Finale t={t} />
      <Grain frame={f} opacity={0.04} />
      <AbsoluteFill style={{background: '#000', opacity: out}} />
    </AbsoluteFill>
  );
};
