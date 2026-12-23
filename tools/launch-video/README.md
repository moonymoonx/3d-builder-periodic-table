# Launch video generator

Source for the 41-second Porcelain & Ink launch film. Product frames are captured from the live `index.html` page. The MP4 itself is not stored in git.

## Rebuild

1. Serve the repo root:

```bash
python3 -m http.server 8765
```

2. Capture real product clips (Playwright + Chromium + FFmpeg):

```bash
cd tools/launch-video
npm i playwright
npx playwright install chromium
node capture.mjs
```

3. Synthesize the soundtrack, then normalize to about -14 LUFS:

```bash
python3 synth_audio.py
ffmpeg -y -i soundtrack.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 soundtrack-norm.wav
```

4. Copy `clips/*.mp4` and `soundtrack-norm.wav` into `remotion/public/` as `soundtrack.wav`, then render:

```bash
cd remotion
npm i
npx remotion render Launch ../periodic-table-launch.mp4 --gl=angle --codec=h264 --audio-codec=aac --crf=16
```

The composition is 1920×1080, 30 fps, 1230 frames.
