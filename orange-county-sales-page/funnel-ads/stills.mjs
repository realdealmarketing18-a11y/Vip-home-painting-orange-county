import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'path';
const [,, ...specs] = process.argv; // id:frame,frame
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
for (const spec of specs) {
  const [id, frames] = spec.split(':');
  const composition = await selectComposition({ serveUrl, id, browserExecutable: '/tmp/chromium' });
  for (const fr of frames.split(',')) {
    await renderStill({ composition, serveUrl, output: `out/stills/${id}-${fr}.jpg`, frame: Number(fr), imageFormat: 'jpeg', jpegQuality: 70, scale: 0.5, browserExecutable: '/tmp/chromium' });
  }
  console.log('done', id);
}
