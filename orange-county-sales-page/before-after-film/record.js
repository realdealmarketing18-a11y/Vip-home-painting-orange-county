#!/usr/bin/env node
/* Records the film into MP4s for posts — frame by frame, so every video is
   identical to what plays on the page.
     node record.js                 → all three formats
     node record.js 9x16            → one format
   Needs: Playwright + Chrome, ffmpeg, and the repo served on :8765
     (from the repo root:  python3 -m http.server 8765) */
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const FPS = 30;
const SIZES = { '16x9': [1920, 1080], '9x16': [1080, 1920], '4x5': [1080, 1350] };
const URL = 'http://localhost:8765/orange-county-sales-page/before-after-film/';
const OUT = path.join(__dirname, 'video');
const exe = process.env.CHROME || '/usr/bin/google-chrome';

async function record(ratio) {
  const [w, h] = SIZES[ratio];
  const browser = await chromium.launch({ executablePath: exe });
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(`${URL}?ratio=${ratio}&render=1&t=0`);
  await page.waitForFunction(() => window.__ready);
  await page.waitForLoadState('networkidle');
  const file = path.join(OUT, `vip-before-after-${ratio}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const DUR = await page.evaluate(() => window.VIPFilm.DUR);
  for (let i = 0; i < FPS * DUR; i++) {
    await page.evaluate(t => window.__film.render(t), i / FPS);
    const buf = await page.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  await browser.close();
  console.log('wrote', file);
}

(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  const list = process.argv[2] ? [process.argv[2]] : Object.keys(SIZES);
  for (const r of list) await record(r);
})();
