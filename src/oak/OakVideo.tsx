import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Img, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {Grain} from '../components/primitives';
import {clamp01, easeIn, easeInOut, easeOut, lerp, prog} from '../lib';
import {OC, OF, OFPS, OTL, OWORDS} from './lib';

const {open, urdu, fin, shots} = OTL;
const SHOT_END = [...shots.slice(1), OTL.duration];
const XFADE = 1.1;

const useOakFonts = () => {
  const [h] = useState(() => delayRender('fonts'));
  useEffect(() => {
    Promise.all([
      document.fonts.load('italic 400 100px "Instrument Serif"'),
      document.fonts.load('400 100px "Instrument Serif"'),
      document.fonts.load('600 20px "JetBrains Mono"'),
      document.fonts.load('600 20px "Inter Variable"'),
      document.fonts.load('700 80px "Amiri"', 'سبحان الله'),
    ]).then(() => continueRender(h));
  }, [h]);
};

/** Full-bleed illustrations: slow drift in alternating directions, long dissolves. */
const Shots: React.FC<{t: number}> = ({t}) => (
  <>
    {shots.map((s, i) => {
      const end = SHOT_END[i];
      if (t < s - 0.05 || t > end + XFADE) return null;
      const k = clamp01((t - s) / (end - s + XFADE));
      const zoomIn = i % 2 === 0;
      const scale = zoomIn ? lerp(1.02, 1.1, easeInOut(k)) : lerp(1.11, 1.03, easeInOut(k));
      const dir = i % 3 === 1 ? -1 : 1;
      const x = dir * lerp(-22, 22, k);
      const y = (i % 4 < 2 ? 1 : -1) * lerp(-8, 8, k);
      const fade = i === 0 ? prog(t, 0, 1.2, easeOut) : prog(t, s, s + XFADE, easeInOut);
      return (
        <AbsoluteFill key={i} style={{opacity: fade}}>
          <Img
            src={staticFile(`oak/shot${String(i + 1).padStart(2, "0")}.jpg`)}
            style={{width: '100%', height: '100%', objectFit: 'cover', transform: `translate(${x}px, ${y}px) scale(${scale})`}}
          />
        </AbsoluteFill>
      );
    })}
  </>
);

const CHUNKS = (() => {
  const out: {words: typeof OWORDS; start: number; end: number}[] = [];
  let cur: typeof OWORDS = [];
  OWORDS.forEach((w, i) => {
    cur.push(w);
    const next = OWORDS[i + 1];
    const len = cur.reduce((n, x) => n + x.text.length + 1, 0);
    if (/[.?!]$/.test(w.text) || (/,$/.test(w.text) && len > 24) || len > 46 || !next || next.start - w.end > 0.6) {
      out.push({words: cur, start: cur[0].start - 0.1, end: next ? Math.min(next.start - 0.1, w.end + 1.6) : w.end + 0.5});
      cur = [];
    }
  });
  return out;
})();

const Captions: React.FC<{t: number}> = ({t}) => {
  const c = CHUNKS.find((x) => t >= x.start && t < x.end);
  if (!c) return null;
  const k = prog(t, c.start, c.start + 0.18, easeOut) * (1 - prog(t, c.end - 0.12, c.end, easeIn));
  return (
    <div style={{position: 'absolute', left: 160, right: 160, bottom: 82, textAlign: 'center', opacity: k, transform: `translateY(${(1 - k) * 8}px)`}}>
      <span style={{fontFamily: OF.sans, fontWeight: 600, fontSize: 54, lineHeight: 1.3, color: OC.cream, textShadow: '0 2px 4px rgba(0,0,0,0.85), 0 0 26px rgba(0,0,0,0.6)'}}>
        {c.words.map((w, i) => (
          <span key={i} style={{color: t >= w.start - 0.03 && t < w.end + 0.1 ? OC.amber : OC.cream}}>
            {w.text}
            {i < c.words.length - 1 ? ' ' : ''}
          </span>
        ))}
      </span>
    </div>
  );
};

const UrduTag: React.FC<{t: number}> = ({t}) => {
  const a = prog(t, urdu[0], urdu[0] + 0.3, easeOut) * (1 - prog(t, urdu[1] - 0.3, urdu[1], easeIn));
  if (a <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 92, textAlign: 'center', opacity: a}}>
      <span style={{fontFamily: OF.serif, fontStyle: 'italic', fontSize: 46, color: OC.creamDim, textShadow: '0 2px 10px rgba(0,0,0,0.8)'}}>( speaking in Urdu )</span>
    </div>
  );
};

const Title: React.FC<{t: number}> = ({t}) => {
  const a = prog(t, open.title, open.title + 1.4, easeOut) * (1 - prog(t, open.out - 1.2, open.out, easeIn));
  if (a <= 0) return null;
  const c = prog(t, open.credit, open.credit + 1.2, easeOut);
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: a}}>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 55% at 50% 46%, rgba(8,5,2,0.72) 0%, rgba(8,5,2,0.45) 55%, rgba(8,5,2,0) 100%)'}} />
      <div style={{textAlign: 'center', transform: `translateY(${(1 - a) * 18 - 70}px)`}}>
        <div style={{fontFamily: OF.serif, fontSize: 150, lineHeight: 1, color: OC.cream, textShadow: '0 4px 40px rgba(0,0,0,0.7)'}}>
          The Oak <span style={{fontStyle: 'italic', color: OC.amber}}>and the Fly</span>
        </div>
        <div style={{marginTop: 34, opacity: c, fontFamily: OF.mono, fontWeight: 600, fontSize: 28, letterSpacing: '0.3em', color: OC.cream, textShadow: '0 2px 14px rgba(0,0,0,0.9)'}}>
          SHAIKH MIRZA YAWAR BAIG
        </div>
        <div style={{marginTop: 12, opacity: c, fontFamily: OF.serif, fontStyle: 'italic', fontSize: 34, color: OC.creamDim, textShadow: '0 2px 14px rgba(0,0,0,0.9)'}}>
          from “10 Lessons From My Life”
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Finale: React.FC<{t: number}> = ({t}) => {
  const a = prog(t, fin.words, fin.words + 1.2, easeOut);
  if (a <= 0) return null;
  const ar = prog(t, fin.tasbih, fin.tasbih + 1.2, easeOut);
  const cr = prog(t, fin.credit, fin.credit + 1, easeOut);
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
      <AbsoluteFill style={{background: `rgba(10,7,4,${0.3 * a})`}} />
      <AbsoluteFill style={{opacity: a, background: 'radial-gradient(ellipse 60% 55% at 50% 46%, rgba(8,5,2,0.72) 0%, rgba(8,5,2,0.45) 55%, rgba(8,5,2,0) 100%)'}} />
      <div style={{textAlign: 'center', transform: 'translateY(-20px)'}}>
        <div style={{fontFamily: OF.serif, fontSize: 96, lineHeight: 1.1, color: OC.cream, opacity: a, transform: `translateY(${(1 - a) * 20}px)`, textShadow: '0 4px 30px rgba(0,0,0,0.6)'}}>
          Recognise <span style={{fontStyle: 'italic', color: OC.amber}}>Allah</span> in His creation.
        </div>
        <div style={{direction: 'rtl', marginTop: 44, fontFamily: OF.arabic, fontWeight: 700, fontSize: 104, lineHeight: 1.5, color: OC.amber, opacity: ar, transform: `translateY(${(1 - ar) * 16}px)`, textShadow: '0 4px 30px rgba(0,0,0,0.6)'}}>
          سُبْحَانَ ٱللَّٰهِ
        </div>
        <div style={{marginTop: 40, opacity: cr, fontFamily: OF.mono, fontWeight: 600, fontSize: 26, letterSpacing: '0.3em', color: OC.creamDim}}>
          SHAIKH MIRZA YAWAR BAIG · 10 LESSONS FROM MY LIFE
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const OakVideo: React.FC = () => {
  useOakFonts();
  const f = useCurrentFrame();
  const t = f / OFPS;
  const out = prog(t, fin.fade, OTL.duration, easeIn);
  return (
    <AbsoluteFill style={{background: OC.ink}}>
      <Shots t={t} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.38) 100%)'}} />
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0) 68%, rgba(0,0,0,0.5) 100%)'}} />
      <Title t={t} />
      <UrduTag t={t} />
      {t < fin.words ? <Captions t={t} /> : null}
      <Finale t={t} />
      <Grain frame={f} opacity={0.04} />
      <AbsoluteFill style={{background: '#000', opacity: out}} />
    </AbsoluteFill>
  );
};
