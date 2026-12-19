# @davidkit/hcf-video

Optional video add-on for [`@davidkit/hcf`](https://www.npmjs.com/package/@davidkit/hcf). It brings its own `ffmpeg` binary (tens of MB), which is why it isn't part of the main package.

```bash
npm i @davidkit/hcf @davidkit/hcf-video
npx @davidkit/hcf convert anim.html -o clip.mp4 --width 640 --height 360 --frames 60 --fps 30
```

`{{t}}` (0 to 1), `{{i}}`, `{{n}}`, `{{s}}` (seconds) and math like `{{ sin(t*6.283)*20 }}` work in your HTML/CSS. Prefer your own ffmpeg? Set `FFMPEG_PATH` and skip this package.
