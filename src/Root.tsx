import React from 'react';
import {Composition, Still} from 'remotion';
import {ArticleCover} from './ArticleCover';
import {EffortVideo} from './EffortVideo';
import {ElephantVideo} from './elephant/ElephantVideo';
import {EFPS, EH, ETL, EW} from './elephant/lib';
import {FPS, H, TL, W} from './lib';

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
    <Composition
      id="ElephantBrief"
      component={ElephantVideo}
      durationInFrames={Math.round(ETL.duration * EFPS)}
      fps={EFPS}
      width={EW}
      height={EH}
    />
    <Still id="ArticleCover" component={ArticleCover} width={2000} height={800} />
  </>
);
