// Clip Grabber for X: background service worker.
// Does the actual download. If the page didn't give us a link, asks X's public embed API.
async function lookup(id) {
  const token = ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, '');
  const r = await fetch(`https://cdn.syndication.twimg.com/tweet-result?id=${id}&token=${token}`);
  if (!r.ok) return null;
  const data = await r.json();
  const media = [...(data.mediaDetails || []), ...(data.quoted_tweet?.mediaDetails || [])];
  for (const m of media) {
    const mp4s = (m.video_info?.variants || []).filter(v => v.content_type === 'video/mp4');
    mp4s.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
    if (mp4s[0]) return mp4s[0].url;
  }
  return null;
}

async function ensureOffscreen() {
  if (await chrome.offscreen.hasDocument()) return;
  await chrome.offscreen.createDocument({
    url: 'offscreen.html',
    reasons: ['BLOBS'],
    justification: 'Convert GIF videos to .gif files'
  }).catch(err => { if (!/single offscreen/i.test(err.message)) throw err; });
}

// X serves GIFs as MP4s; the offscreen page re-encodes them as real GIFs.
async function convertToGif(url) {
  await ensureOffscreen();
  const res = await chrome.runtime.sendMessage({ target: 'offscreen', type: 'gif', url });
  if (!res?.ok) throw new Error(res?.error || 'GIF conversion failed');
  return res.blobUrl;
}

chrome.runtime.onMessage.addListener((msg, _sender, reply) => {
  if (msg.type !== 'download') return;
  (async () => {
    let url = msg.url;
    for (const id of msg.ids || []) {
      if (url) break;
      url = await lookup(id).catch(() => null);
    }
    if (!url) return reply({ ok: false, error: 'no video link found' });

    let blobUrl;
    if (msg.kind === 'gif') {
      try { url = blobUrl = await convertToGif(url); }
      catch (err) { return reply({ ok: false, error: err.message }); }
    }

    const filename = msg.filename.replace(/[^\w.-]/g, '_');
    chrome.downloads.download({ url, filename }, id => {
      if (blobUrl) setTimeout(() => chrome.runtime.sendMessage({ target: 'offscreen', type: 'revoke', blobUrl }), 60000);
      reply(chrome.runtime.lastError ? { ok: false, error: chrome.runtime.lastError.message } : { ok: true, id });
    });
  })();
  return true;
});
