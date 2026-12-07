// Clip Grabber for X: offscreen GIF encoder.
// Hidden page that turns X's GIF MP4s into real .gif files.
import { GIFEncoder, quantize, applyPalette } from './gifenc.js';

const FPS = 15;
const MAX_WIDTH = 480;
const MAX_FRAMES = 600; // 40s at 15fps

const once = (el, ev) => new Promise((ok, fail) => {
  el.addEventListener(ev, ok, { once: true });
  el.addEventListener('error', () => fail(new Error('video failed to load')), { once: true });
});

async function toGif(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('fetch failed: ' + res.status);
  const src = URL.createObjectURL(await res.blob());
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    video.src = src;
    await once(video, 'loadeddata');

    const scale = Math.min(1, MAX_WIDTH / video.videoWidth);
    const w = Math.round(video.videoWidth * scale);
    const h = Math.round(video.videoHeight * scale);
    const ctx = Object.assign(document.createElement('canvas'), { width: w, height: h })
      .getContext('2d', { willReadFrequently: true });

    const gif = GIFEncoder();
    const frames = Math.min(MAX_FRAMES, Math.max(1, Math.floor(video.duration * FPS)));
    for (let i = 0; i < frames; i++) {
      video.currentTime = Math.min(i / FPS + 0.001, video.duration - 0.001);
      await once(video, 'seeked');
      ctx.drawImage(video, 0, 0, w, h);
      const { data } = ctx.getImageData(0, 0, w, h);
      const palette = quantize(data, 256);
      gif.writeFrame(applyPalette(data, palette), w, h, { palette, delay: 1000 / FPS });
    }
    gif.finish();
    return URL.createObjectURL(new Blob([gif.bytes()], { type: 'image/gif' }));
  } finally {
    URL.revokeObjectURL(src);
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.target !== 'offscreen') return;
  if (msg.type === 'gif') {
    toGif(msg.url)
      .then(blobUrl => reply({ ok: true, blobUrl }))
      .catch(err => reply({ ok: false, error: err.message }));
    return true;
  }
  if (msg.type === 'revoke') URL.revokeObjectURL(msg.blobUrl);
});
