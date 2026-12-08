// Reads ads from the data Facebook puts in Ad Library pages (script tags of type application/json).
// Used by facebook.js on Ad Library pages, and injected by background.js into the background tab it opens.
(() => {
  if (self.docuraAd) return;

  const txt = v => (v && typeof v === "object" ? v.text || "" : v || "").trim();

  function findAds(doc) {
    const ads = new Map();
    const walk = (o, depth) => {
      if (!o || typeof o !== "object" || depth > 80) return;
      if (o.ad_archive_id && o.snapshot) {
        if (!ads.has(String(o.ad_archive_id))) ads.set(String(o.ad_archive_id), o);
        return;
      }
      for (const k in o) walk(o[k], depth + 1);
    };
    for (const s of doc.querySelectorAll('script[type="application/json"]')) {
      const t = s.textContent;
      if (!t.includes("ad_archive_id")) continue;
      try { walk(JSON.parse(t), 0); } catch (_) {}
    }
    return ads;
  }

  const extOf = (url, fallback) => {
    try { const m = new URL(url).pathname.match(/\.(mp4|jpe?g|png|webp|gif)$/i); if (m) return m[1].toLowerCase().replace("jpeg", "jpg"); } catch (_) {}
    return fallback;
  };

  // One ad in a plain shape: page, text and a list of media files
  function shape(a) {
    const s = a.snapshot, id = String(a.ad_archive_id);
    const media = [], seen = new Set();
    const add = (kind, url, label, ext) => {
      if (!url || typeof url !== "string" || seen.has(url)) return;
      seen.add(url);
      media.push({ kind, url, label, ext: extOf(url, ext) });
    };
    const vids = [].concat(s.videos || [], s.extra_videos || []);
    const imgs = [].concat(s.images || [], s.extra_images || []);
    for (const c of s.cards || []) (c.video_hd_url || c.video_sd_url ? vids : imgs).push(c);
    vids.forEach((v, i) => {
      const n = vids.length > 1 ? " " + (i + 1) : "";
      add("video", v.video_hd_url, "Video" + n + " · HD", "mp4");
      add("video", v.video_sd_url, "Video" + n + (v.video_hd_url ? " · SD" : ""), "mp4");
    });
    imgs.forEach((m, i) => add("image", m.original_image_url || m.resized_image_url, "Image" + (imgs.length > 1 ? " " + (i + 1) : ""), "jpg"));
    vids.forEach((v, i) => add("cover", v.video_preview_image_url, "Video" + (vids.length > 1 ? " " + (i + 1) : "") + " cover", "jpg"));

    const texts = [];
    const pushText = t => { t = txt(t); if (t && !texts.includes(t)) texts.push(t); };
    pushText(s.body);
    for (const c of s.cards || []) pushText(c.body);
    const start = a.start_date ? new Date(a.start_date * 1000).toISOString().slice(0, 10) : "";
    const end = a.end_date ? new Date(a.end_date * 1000).toISOString().slice(0, 10) : "";
    return {
      id,
      page: s.page_name || "",
      pageUrl: s.page_profile_uri || "",
      title: txt(s.title),
      link: s.link_url || ((s.cards || [])[0] || {}).link_url || "",
      cta: s.cta_text || "",
      texts,
      start, end,
      active: !!a.is_active,
      preview: (media.find(m => m.kind === "image" || m.kind === "cover") || {}).url || "",
      media,
    };
  }

  function adText(ad) {
    const lines = [
      "Library ID: " + ad.id,
      "Page: " + ad.page,
      ad.pageUrl && "Page link: " + ad.pageUrl,
      ad.start && "Started running: " + ad.start + (ad.end && ad.end !== ad.start ? " (until " + ad.end + ")" : ""),
      ad.title && "Headline: " + ad.title,
      ad.cta && "Button: " + ad.cta,
      ad.link && "Links to: " + ad.link,
      "Ad Library: https://www.facebook.com/ads/library/?id=" + ad.id,
      "",
      ...ad.texts.flatMap((t, i) => [ad.texts.length > 1 ? "--- Text, version " + (i + 1) + " ---" : "--- Ad text ---", t, ""]),
      "--- Media ---",
      ...ad.media.map(m => m.label + ": " + m.url),
      "",
      "Saved with Docura Ad Downloader",
    ];
    return lines.filter(l => l !== false && l != null).join("\n");
  }

  self.docuraAd = {
    one: id => { const a = findAds(document).get(String(id)); return a ? shape(a) : null; },
    all: () => [...findAds(document).values()].map(shape),
    text: adText,
    // The page fills in after load; wait up to `ms` for the ad to appear
    wait: async (id, ms = 20000) => {
      const end = Date.now() + ms;
      for (;;) {
        const ad = self.docuraAd.one(id);
        if (ad) return ad;
        if (Date.now() > end) return null;
        await new Promise(r => setTimeout(r, 500));
      }
    },
  };
})();
