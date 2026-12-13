import React from 'react';
import {clamp01, easeOut, prog} from '../lib';
import type {Light} from './types';

/**
 * Points of light on a drawn bridge, for scenes whose still is a perspective bridge.
 * The geometry is the one the still was drawn with (B29's source/draw_b29.py): change both together.
 * Everything is a function of t, so the render is deterministic.
 */
const F = 1150;
const HALF_W = 0.42;
export type View = {hor: number; camH: number};
const DEFAULT_VIEW: View = {hor: 700, camH: 3.2};

const xoff = (d: number) => 4.0 * Math.sin((d - 5) / 22) * clamp01((d - 5) / 40);
const deckIn = (v: View, d: number) => ({x: 540 + (F * xoff(d)) / d, y: v.hor + (F * v.camH) / d, hw: (F * HALF_W) / d});

const LOOK: Record<Light['kind'], {r: number; h: number; core: string; halo: string; pool: string}> = {
  sun: {r: 1.6, h: 1.1, core: 'rgba(255,250,236,1)', halo: 'rgba(255,196,110,0.85)', pool: 'rgba(255,190,110,0.32)'},
  star: {r: 0.55, h: 1.0, core: 'rgba(245,248,255,1)', halo: 'rgba(170,196,255,0.8)', pool: 'rgba(170,196,255,0.22)'},
  lamp: {r: 0.42, h: 0.9, core: 'rgba(255,236,200,1)', halo: 'rgba(255,150,60,0.85)', pool: 'rgba(255,150,60,0.26)'},
  flicker: {r: 0.16, h: 0.25, core: 'rgba(255,230,190,1)', halo: 'rgba(255,140,50,0.9)', pool: 'rgba(255,140,50,0.3)'},
};

/** On most of the time; every couple of seconds it sputters out and lights again. */
const flickerLevel = (t: number) => {
  const ph = (t * 0.55) % 1;
  const out = ph > 0.58 && ph < 0.78 ? 1 - Math.sin(((ph - 0.58) / 0.2) * Math.PI) : 1;
  const sputter = 0.85 + 0.15 * Math.sin(t * 37) * Math.sin(t * 13.3);
  return clamp01(out * sputter);
};

const Orb: React.FC<{light: Light; t: number; view: View; ghost?: number}> = ({light, t, view, ghost = 0}) => {
  const look = LOOK[light.kind];
  const t0 = light.start;
  const v = light.v ?? 0;
  let el = Math.max(0, t - t0);
  let caught = 0;
  if (light.snag !== undefined && v > 0 && light.snag > light.d) {
    const ts = (light.snag - light.d) / v;
    const hold = light.hold ?? 2;
    if (el > ts) {
      caught = el < ts + hold ? Math.sin(((el - ts) / hold) * Math.PI) : 0;
      el = el < ts + hold ? ts : el - hold;
    }
  }
  let run = el * v;
  if (light.every) run = run % (light.every * v);
  const d = light.d + run;
  if (d < 2.2 || d > 400) return null;
  const {x: cx, y: cy} = deckIn(view, d);
  const x = cx + (F * (light.lat ?? 0)) / d + caught * Math.sin(t * 31) * Math.max(1.5, 60 / d);
  const y = cy - (F * (light.h ?? look.h)) / d;
  const r = Math.max(2.2, (F * look.r * (light.scale ?? 1)) / d);
  const appear = prog(t, t0, t0 + 0.5, easeOut);
  const fog = Math.exp(-d / 90);
  let level = appear * fog * (ghost ? 0.5 * (1 - ghost) : 1);
  if (light.kind === 'flicker') level *= flickerLevel(t - t0);
  if (caught) level *= 1 - 0.45 * caught;
  if (light.outAt !== undefined && t > light.outAt) {
    const k = t - light.outAt;
    level *= k < 0.9 ? (1 - k / 0.9) * (0.6 + 0.4 * Math.abs(Math.sin(k * 23))) : 0;
  }
  if (light.kind === 'lamp') level *= 0.92 + 0.08 * Math.sin(t * 9 + light.d);
  if (light.kind === 'star') level *= 0.9 + 0.1 * Math.sin(t * 5 + light.d * 3);
  if (level <= 0.002) return null;
  const blob = (size: number, bg: string, o: number, sy = 1): React.CSSProperties => ({
    position: 'absolute',
    left: x - size,
    top: y - size * sy,
    width: size * 2,
    height: size * 2 * sy,
    borderRadius: '50%',
    background: `radial-gradient(closest-side, ${bg}, transparent)`,
    opacity: o,
    mixBlendMode: 'screen',
  });
  const pool = cy;
  return (
    <>
      {ghost ? null : (
        <div
          style={{
            ...blob(r * 1.5, look.pool, level),
            top: pool - r * 1.5 * 0.2,
            height: r * 1.5 * 0.4,
          }}
        />
      )}
      <div style={blob(r * 2.0, look.halo.replace(/[\d.]+\)$/, '0.28)'), level)} />
      <div style={blob(r, look.halo, level)} />
      <div style={blob(r * 0.34, look.core, Math.min(1, level * 1.4))} />
      {light.kind === 'star' && !ghost ? (
        <>
          <div style={{...blob(r * 1.8, look.core, level * 0.8, 0.04)}} />
          <div style={{...blob(r * 0.06 + 1, look.core, level * 0.8, 28)}} />
        </>
      ) : null}
    </>
  );
};

export const BridgeLights: React.FC<{lights: Light[]; t: number; view?: View}> = ({lights, t, view = DEFAULT_VIEW}) => (
  <div style={{position: 'absolute', inset: 0}}>
    {lights.map((l, i) => (
      <React.Fragment key={i}>
        {(l.v ?? 0) > 10
          ? [5, 4, 3, 2, 1].map((k) => <Orb key={k} light={l} t={t - k * 0.03} view={view} ghost={k / 6} />)
          : null}
        <Orb light={l} t={t} view={view} />
      </React.Fragment>
    ))}
  </div>
);
