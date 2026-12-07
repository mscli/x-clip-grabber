// Runs in the page. Watches X's own API responses and pulls out MP4 links for every video it sees.
(() => {
  const found = {};

  function bestMp4(videoInfo) {
    const mp4s = (videoInfo?.variants || []).filter(v => v.content_type === 'video/mp4');
    mp4s.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0));
    return mp4s[0]?.url;
  }

  function walk(node, depth = 0) {
    if (!node || typeof node !== 'object' || depth > 60) return;
    if (Array.isArray(node)) { for (const n of node) walk(n, depth + 1); return; }
    if (node.video_info && node.id_str) {
      const url = bestMp4(node.video_info);
      if (url) {
        found['m' + node.id_str] = url; // media id (matches the poster image)
        const m = /status\/(\d+)/.exec(node.expanded_url || '');
        if (m && !found['t' + m[1]]) found['t' + m[1]] = url; // tweet id
      }
    }
    // Retweets/quotes: let the outer tweet id resolve to its first video too.
    if (node.legacy?.id_str && node.legacy.extended_entities?.media) {
      const v = node.legacy.extended_entities.media.find(x => x.video_info);
      const url = v && bestMp4(v.video_info);
      if (url && !found['t' + node.legacy.id_str]) found['t' + node.legacy.id_str] = url;
    }
    for (const k in node) walk(node[k], depth + 1);
  }

  function handle(text) {
    if (!text || text[0] !== '{') return;
    try {
      walk(JSON.parse(text));
      window.postMessage({ __xcg: true, found }, location.origin);
    } catch {}
  }

  const isApi = u => /\/(graphql|i\/api)\//.test(u || '');

  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    if (isApi(String(url))) {
      this.addEventListener('load', () => {
        if (this.responseType === '' || this.responseType === 'text') handle(this.responseText);
      });
    }
    return open.apply(this, arguments);
  };

  const origFetch = window.fetch;
  window.fetch = async function (input) {
    const res = await origFetch.apply(this, arguments);
    const url = typeof input === 'string' ? input : input?.url;
    if (isApi(url)) res.clone().text().then(handle).catch(() => {});
    return res;
  };
})();
