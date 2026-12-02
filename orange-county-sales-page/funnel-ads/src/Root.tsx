import React from 'react';
import { Composition } from 'remotion';
import { AD1_DUR, Ad1Scroll } from './Ad1';
import { AD2_DUR, Ad2Curiosity } from './Ad2';
import { AD3_DUR, Ad3Cta } from './Ad3';
import { FontGate } from './lib';

const V = { durationInFrames: 480, fps: 30, width: 1080, height: 1920 };
const G = (C: React.FC<any>) => (p: any) => <FontGate><C {...p} /></FontGate>;
export const Root: React.FC = () => (
  <>
    <Composition id="Ad1-ScrollStopper" component={G(Ad1Scroll)} {...V} durationInFrames={AD1_DUR} />
    <Composition id="Ad2-CuriosityBuilder" component={G(Ad2Curiosity)} {...V} durationInFrames={AD2_DUR} />
    <Composition id="Ad3-CTA-HeadlineA" component={G(Ad3Cta)} defaultProps={{ variant: 'A' }} {...V} durationInFrames={AD3_DUR} />
    <Composition id="Ad3-CTA-HeadlineB" component={G(Ad3Cta)} defaultProps={{ variant: 'B' }} {...V} durationInFrames={AD3_DUR} />
  </>
);
