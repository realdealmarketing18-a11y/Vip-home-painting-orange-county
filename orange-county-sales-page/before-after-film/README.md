# Before & After Film — one build for the sales page and every post

A 30-second story: the before house, the options around it, each choice landing on the
house in visualizer order (Color scheme → Lighting → Texture & Material → Finishing
touches → Their home), then the call to action.

## What's here
| File | What it is |
|---|---|
| `story.js` | **The only file to edit.** Hook, choices, reasons, photos. Client lines are marked `SWAP:CLIENT`. |
| `film.js` · `film.css` | The animation. Same code for every format. Nothing client-specific. |
| `index.html` | Preview player: `?ratio=16x9` (page), `?ratio=9x16` (Reels/Stories/TikTok), `?ratio=4x5` (feed). |
| `record.js` | Records the film into the MP4s in `video/`. |
| `img/` | The house photos, all lined up to one frame so the house never shifts between steps. |
| `video/` | `vip-before-after-9x16.mp4`, `-4x5.mp4`, `-16x9.mp4` for posts; `-web*.mp4` + posters for the page. |

## Swap in a real client
1. Get written permission + a before photo of their home.
2. Render their scheme and add-ons from that photo (same way as `viz-photos/`), line them up to
   one frame, save into `img/`.
3. Edit the `SWAP:CLIENT` lines in `story.js`, set `illustrative: false`.
4. From the repo root: `python3 -m http.server 8765`, then `node orange-county-sales-page/before-after-film/record.js`.
5. Re-make the web cuts (commands below). The sales page picks them up automatically.

```
cd orange-county-sales-page/before-after-film/video
ffmpeg -y -i vip-before-after-16x9.mp4 -vf scale=1280:720 -c:v libx264 -crf 27 -pix_fmt yuv420p -movflags +faststart -an vip-before-after-web.mp4
ffmpeg -y -i vip-before-after-4x5.mp4  -vf scale=720:900  -c:v libx264 -crf 27 -pix_fmt yuv420p -movflags +faststart -an vip-before-after-web-4x5.mp4
ffmpeg -y -ss 26.5 -i vip-before-after-16x9.mp4 -frames:v 1 -vf scale=1280:720 -q:v 4 poster.jpg
ffmpeg -y -ss 26.5 -i vip-before-after-4x5.mp4  -frames:v 1 -vf scale=720:900  -q:v 4 poster-4x5.jpg
```

## Rules this film follows
- Illustrative homeowner is labeled on screen, on the end card and on the page.
- Phone is `config.phone`: (949) 418-6461. No "free", no "AI", no ratings.
- Paint colors show as paint cans, never flat chips.
- Videos are silent; add music in the posting app.

## Film tools (voiceover, captions, cleanup)
Work sessions reset, so run the setup once per session (a few minutes):
```
bash orange-county-sales-page/before-after-film/tools/setup.sh
```
Then, from `orange-county-sales-page/before-after-film/`:
```
# 1. Trim dead air out of the voiceover take
~/filmtools/bin/auto-editor vo-raw.wav -o vo.wav --no-open
# 2. Word-timed captions from the voiceover (writes vo.json with each word's start/end)
~/filmtools/bin/whisperx vo.wav --model small --language en --compute_type int8 --device cpu --output_format json
# 3. Upscale a soft photo or frame 4x
~/filmtools/bin/python tools/upscale.py img/in.jpg img/in-4x.png
# 4. Put the voiceover on a recorded film
ffmpeg -y -i video/vip-before-after-9x16.mp4 -i vo.wav -c:v copy -c:a aac -b:a 192k -shortest video/vip-before-after-9x16-vo.mp4
# 5. Cut a crew clip to 2.5s and fit it to 9:16
ffmpeg -y -ss 0 -t 2.5 -i crew.mp4 -vf "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920" -an img/crew-9x16.mp4
```
WhisperX needs `huggingface.co` reachable to download its speech model the first time.
