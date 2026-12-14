import React from 'react';
import {Composition, Still} from 'remotion';
import {ArticleCover} from './ArticleCover';
import {EffortVideo} from './EffortVideo';
import {FPS, H, TL, W} from './lib';
import {Reel} from './reel/Reel';
import {ReelCover} from './reel/Cover';
import {RH, RW, Timeline} from './reel/theme';
import jahannam from '../reels/jahannam/timeline.json';
import jahannamShort from '../reels/jahannam/timeline.short.json';

// Evidence reels: one entry per reels/<name>/timeline*.json (see .claude/skills/evidence-reel).
const REELS: [string, Timeline][] = [
  ['Reel-jahannam', jahannam as unknown as Timeline],
  ['Reel-jahannam-short', jahannamShort as unknown as Timeline],
];

export const Root: React.FC = () => (
  <>
    <Composition
      id="EffortVideo"
      component={EffortVideo}
      durationInFrames={Math.round(TL.duration * FPS)}
      fps={FPS}
      width={W}
      height={H}
    />
    {REELS.map(([id, tl]) => (
      <Composition key={id} id={id} component={Reel} defaultProps={{tl}} durationInFrames={Math.round(tl.duration * tl.fps)} fps={tl.fps} width={RW} height={RH} />
    ))}
    <Still id="Cover-jahannam" component={ReelCover} defaultProps={{tl: jahannam as unknown as Timeline}} width={RW} height={RH} />
    <Still id="ArticleCover" component={ArticleCover} width={2000} height={800} />
  </>
);
