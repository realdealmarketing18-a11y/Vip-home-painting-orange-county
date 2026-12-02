import React from 'react';
import { Composition } from 'remotion';
import { Ad1Scroll } from './Ad1';
import { Ad2Curiosity } from './Ad2';
import { Ad3Cta } from './Ad3';
import { FontGate } from './lib';

const V = { durationInFrames: 480, fps: 30, width: 1080, height: 1920 };
const G = (C: React.FC<any>) => (p: any) => <FontGate><C {...p} /></FontGate>;
export const Root: React.FC = () => (
  <>
    <Composition id="Ad1-ScrollStopper" component={G(Ad1Scroll)} {...V} />
    <Composition id="Ad2-CuriosityBuilder" component={G(Ad2Curiosity)} {...V} />
    <Composition id="Ad3-CTA-HeadlineA" component={G(Ad3Cta)} defaultProps={{ variant: 'A' }} {...V} />
    <Composition id="Ad3-CTA-HeadlineB" component={G(Ad3Cta)} defaultProps={{ variant: 'B' }} {...V} />
  </>
);
