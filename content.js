// Adds a download button to each video on the page.
const urls = {};
window.addEventListener('message', e => {
  if (e.source === window && e.data?.__xcg) Object.assign(urls, e.data.found);
});

const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 16l-5-5 1.4-1.4 2.6 2.6V4h2v8.2l2.6-2.6L17 11l-5 5zm-7 2h14v2H5z"/></svg>';

function tweetInfo(el) {
  const article = el.closest('article');
  const ids = [];
  let user = 'x';
  for (const a of (article || document).querySelectorAll('a[href*="/status/"]')) {
    const m = /^\/([^/]+)\/status\/(\d+)/.exec(a.getAttribute('href'));
    if (m && !ids.includes(m[2])) { ids.push(m[2]); if (ids.length === 1) user = m[1]; }
  }
  if (!ids.length) {
    const m = /^\/([^/]+)\/status\/(\d+)/.exec(location.pathname);
    if (m) { ids.push(m[2]); user = m[1]; }
  }
  return { ids, user };
}

function findUrl(video, ids) {
  if (video.currentSrc?.startsWith('https://')) return video.currentSrc; // GIFs are plain MP4s
  const m = /(?:_video_thumb|_video)\/(\d+)/.exec(video.poster || '');
  if (m && urls['m' + m[1]]) return urls['m' + m[1]];
  for (const id of ids) if (urls['t' + id]) return urls['t' + id];
  return null;
}

// X plays GIFs as MP4s from /tweet_video/ with a tweet_video_thumb poster.
const isGif = video => /\/tweet_video(_thumb)?\//.test(video.currentSrc + ' ' + video.poster);

function addButton(video) {
  const box = video.closest('[data-testid="videoComponent"]') || video.closest('[data-testid="videoPlayer"]') || video.parentElement;
  if (!box || box.querySelector(':scope > .xcg-btn')) return;
  if (getComputedStyle(box).position === 'static') box.style.position = 'relative';

  const btn = document.createElement('button');
  btn.className = 'xcg-btn';
  btn.innerHTML = ICON;
  const label = () => (isGif(video) ? 'Download GIF' : 'Download video');
  btn.title = label();
  btn.addEventListener('mouseenter', () => {
    if (btn.classList.contains('busy')) return;
    btn.classList.toggle('gif', isGif(video));
    btn.title = label();
  });
  btn.addEventListener('click', async e => {
    e.preventDefault();
    e.stopPropagation();
    if (btn.classList.contains('busy')) return;
    const { ids, user } = tweetInfo(box);
    const gif = isGif(video);
    btn.classList.add('busy');
    btn.title = gif ? 'Converting to GIF…' : 'Starting download…';
    const res = await chrome.runtime.sendMessage({
      type: 'download',
      kind: gif ? 'gif' : 'video',
      url: findUrl(video, ids),
      ids,
      filename: `${user}_${ids[0] || Date.now()}.${gif ? 'gif' : 'mp4'}`
    }).catch(err => ({ ok: false, error: String(err) }));
    btn.classList.remove('busy');
    btn.classList.add(res?.ok ? 'ok' : 'fail');
    btn.title = res?.ok ? 'Downloading…' : 'Download failed: ' + (res?.error || '');
    setTimeout(() => { btn.classList.remove('ok', 'fail'); btn.title = label(); }, 2500);
  }, true);
  ['mousedown', 'pointerdown', 'mouseup'].forEach(t => btn.addEventListener(t, e => e.stopPropagation(), true));
  box.appendChild(btn);
}

const scan = () => document.querySelectorAll('video').forEach(addButton);
new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
