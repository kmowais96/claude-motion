import React, {useEffect, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, useCurrentFrame} from 'remotion';
import {Grain, Mask} from '../components/primitives';
import {clamp01, easeIn, easeOut, prog, rand} from '../lib';
import {GRADES, lin, R, RF, RH, RW, rsp, Scene, Timeline} from './theme';
import {VISUALS} from './visuals';

const useReelFonts = () => {
  const [handle] = useState(() => delayRender('reel fonts'));
  useEffect(() => {
    Promise.all([
      document.fonts.load('600 100px "Cormorant Garamond"'),
      document.fonts.load('italic 600 100px "Cormorant Garamond"'),
      document.fonts.load('400 60px "Amiri"'),
      document.fonts.load('700 60px "Amiri"'),
      document.fonts.load('400 20px "JetBrains Mono"'),
      document.fonts.load('600 20px "JetBrains Mono"'),
      document.fonts.load('400 20px "Inter Variable"'),
    ]).then(() => continueRender(handle));
  }, [handle]);
};

/** How present a scene is at time t: fades in around its start, out as the next one arrives. */
const presence = (t: number, s: Scene, next?: Scene, isFirst = false) => {
  const inK = isFirst ? 1 : prog(t, s.start - 0.3, s.start + 0.3, easeOut);
  const outAt = next ? next.start : Infinity;
  const outK = 1 - prog(t, outAt - 0.25, outAt + 0.1, easeIn);
  return clamp01(inK * outK);
};

/** Words wrapped in *…* are accented; ﷺ is set in the Arabic face. */
const Words: React.FC<{text: string; t0: number; t: number; instant: boolean}> = ({text, t0, t, instant}) => {
  const parts: {w: string; acc: boolean}[] = [];
  text.split(/(\*[^*]+\*)/).forEach((seg) => {
    if (!seg) return;
    const acc = seg.startsWith('*');
    seg.replace(/\*/g, '').split(' ').filter(Boolean).forEach((w) => parts.push({w, acc}));
  });
  return (
    <>
      {parts.map(({w, acc}, i) => {
        const k = instant ? 1 : prog(t, t0 + i * 0.045, t0 + i * 0.045 + 0.5, easeOut);
        const salawat = w.includes('ﷺ');
        return (
          <React.Fragment key={i}>
            <Mask k={k} tilt={3}>
              <span
                style={{
                  color: acc ? R.emberHi : R.ash,
                  fontStyle: acc ? 'italic' : 'normal',
                  fontFamily: salawat ? RF.arabic : undefined,
                  fontSize: salawat ? '0.8em' : undefined,
                }}
              >
                {w}
              </span>
            </Mask>{' '}
          </React.Fragment>
        );
      })}
    </>
  );
};

const Captions: React.FC<{tl: Timeline; t: number}> = ({tl, t}) => {
  const all = tl.scenes.flatMap((s, si) =>
    s.captions.map((c, ci) => ({...c, until: s.captions[ci + 1]?.t ?? s.end + 0.3, first: si === 0 && ci === 0})),
  );
  const cur = [...all].reverse().find((c) => c.t <= t || c.first);
  if (!cur || t > cur.until || t >= tl.outro) return null;
  const out = prog(t, cur.until - 0.14, cur.until, easeIn);
  return (
    <div
      style={{
        position: 'absolute', left: 90, right: 90, top: 1240, height: 260,
        display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
        fontFamily: RF.display, fontWeight: 600, fontSize: 84, lineHeight: 1.04, letterSpacing: '-0.01em',
        opacity: 1 - out, textShadow: '0 4px 30px rgba(0,0,0,0.8)',
      }}
    >
      <div>
        <Words key={cur.t} text={cur.text} t0={cur.t} t={t} instant={cur.first} />
      </div>
    </div>
  );
};

/** Persistent evidence key: four grade pills, the current one lit, with its source underneath. */
const GradeBar: React.FC<{tl: Timeline; t: number; frame: number}> = ({tl, t, frame}) => {
  const idx = Math.max(0, tl.scenes.filter((s) => s.start - 0.25 <= t).length - 1);
  const scene = tl.scenes[idx];
  const prev = tl.scenes[idx - 1];
  const switchAt = scene.start - 0.25;
  const k = idx === 0 ? 1 : rsp(frame, switchAt, {damping: 12, stiffness: 200, mass: 0.7});
  const srcK = idx === 0 ? 1 : prog(t, switchAt, switchAt + 0.45, easeOut);
  const showPrevSrc = prev && prev.src !== scene.src && srcK < 1;
  const color = (g: string) => (R as Record<string, string>)[g];
  return (
    <div style={{position: 'absolute', top: 150, left: 0, width: RW, textAlign: 'center'}}>
      <div style={{fontFamily: RF.mono, fontSize: 22, letterSpacing: '0.26em', color: R.muted, marginBottom: 24}}>
        {tl.brand.toUpperCase()} · EVERY CLAIM GRADED
      </div>
      <div style={{display: 'flex', gap: 12, justifyContent: 'center'}}>
        {GRADES.map((g) => {
          const on = g.id === scene.grade;
          const wasOn = prev && g.id === prev.grade && !on;
          const lit = on ? k : wasOn ? 1 - k : 0;
          const c = color(g.id);
          return (
            <div
              key={g.id}
              style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '14px 22px', borderRadius: 999,
                border: `2px solid ${lit > 0.05 ? c : R.faint}`,
                background: `rgba(0,0,0,${0.35 + 0.2 * lit})`,
                boxShadow: lit > 0.05 ? `0 0 ${28 * lit}px ${c}55` : 'none',
                transform: `scale(${0.92 + 0.12 * lit})`,
                opacity: 0.38 + 0.62 * lit,
                fontFamily: RF.mono, fontWeight: 600, fontSize: 26, letterSpacing: '0.12em',
                color: lit > 0.5 ? R.ash : R.ashDim,
              }}
            >
              <span style={{width: 16, height: 16, borderRadius: 8, background: c, opacity: 0.4 + 0.6 * lit}} />
              {g.label}
            </div>
          );
        })}
      </div>
      <div style={{position: 'relative', height: 44, marginTop: 24, fontFamily: RF.sans, fontSize: 33, fontWeight: 500}}>
        {showPrevSrc && (
          <div style={{position: 'absolute', inset: 0, opacity: 1 - srcK, transform: `translateY(${-14 * srcK}px)`, color: color(prev.grade)}}>
            {prev.src}
          </div>
        )}
        <div style={{position: 'absolute', inset: 0, opacity: srcK, transform: `translateY(${14 * (1 - srcK)}px)`, color: color(scene.grade)}}>
          {scene.src}
        </div>
      </div>
    </div>
  );
};

/** Warm void: heat from below, rising embers, vignette. `dawn` cools it into first light. */
const Backdrop: React.FC<{t: number; heat: number; dawn: number}> = ({t, heat, dawn}) => {
  const embers = Array.from({length: 46}, (_, i) => {
    const speed = 60 + rand(i) * 120;
    const span = RH + 200;
    const y = RH + 100 - ((t * speed + rand(i + 50) * span) % span);
    const x = rand(i + 99) * RW + Math.sin(t * (0.6 + rand(i + 7)) + i) * 26;
    const r = 1.5 + rand(i + 3) * 3.5;
    const life = Math.sin(((RH + 100 - y) / span) * Math.PI);
    return {x, y, r, a: life * (0.35 + 0.65 * rand(i + 11))};
  });
  return (
    <AbsoluteFill style={{background: R.bg}}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(120% 60% at 50% 108%, rgba(255,90,20,${0.42 * heat}) 0%, rgba(138,42,8,${0.28 * heat}) 38%, rgba(9,6,5,0) 72%)`,
        }}
      />
      <AbsoluteFill
        style={{
          opacity: dawn,
          background: `linear-gradient(180deg, ${R.bg} 0%, ${R.dawnTop} 42%, #5B4A6B 70%, ${R.dawnLow} 100%)`,
        }}
      />
      <AbsoluteFill style={{opacity: 1 - dawn * 0.85}}>
        <svg width={RW} height={RH}>
          {embers.map((e, i) => (
            <circle key={i} cx={e.x} cy={e.y} r={e.r} fill={i % 3 ? R.ember : R.emberHi} opacity={e.a * heat} />
          ))}
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(90% 70% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.75) 100%)'}} />
    </AbsoluteFill>
  );
};

const Outro: React.FC<{tl: Timeline; t: number}> = ({tl, t}) => {
  const k = prog(t, tl.outro, tl.outro + 0.8, easeOut);
  if (k <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: 1250, textAlign: 'center', opacity: k, transform: `translateY(${(1 - k) * 24}px)`}}>
      <div style={{fontFamily: RF.display, fontWeight: 600, fontSize: 64, lineHeight: 1.08, color: R.ash}}>
        <Words text={tl.cta.replace('someone else', '*someone else*')} t0={tl.outro} t={t} instant={false} />
      </div>
      <div style={{marginTop: 34, fontFamily: RF.mono, fontSize: 22, letterSpacing: '0.22em', color: R.ashDim}}>
        SAVE · SEND · SAY IT 3×
      </div>
    </div>
  );
};

export const Reel: React.FC<{tl: Timeline}> = ({tl}) => {
  useReelFonts();
  const frame = useCurrentFrame();
  const t = frame / tl.fps;
  const closing = tl.scenes.find((s) => s.visual === 'dawn');
  const dawn = closing ? prog(t, closing.start - 0.4, closing.start + 3, easeOut) : 0;
  const heat = 0.8 + 0.2 * clamp01(lin(t, 0, 3)) - 0.5 * dawn;
  return (
    <AbsoluteFill style={{background: R.bg, color: R.ash}}>
      <Backdrop t={t} heat={heat} dawn={dawn} />
      {tl.scenes.map((s, i) => {
        const a = presence(t, s, tl.scenes[i + 1], i === 0);
        const V = VISUALS[s.visual];
        if (a <= 0.001 || !V) return null;
        return (
          <AbsoluteFill key={s.id} style={{opacity: a}}>
            <V s={s} t={t} frame={frame} tl={tl} />
          </AbsoluteFill>
        );
      })}
      <GradeBar tl={tl} t={t} frame={frame} />
      <Captions tl={tl} t={t} />
      <Outro tl={tl} t={t} />
      <Grain frame={frame} opacity={0.08} />
    </AbsoluteFill>
  );
};
