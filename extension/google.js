// Injected by background.js into a Google Ads Transparency Center tab. It scrolls the page the way a person
// would, so the page loads more ads by itself, and reads each ad card from the page. It never calls Google's
// services directly.
self.docuraCollectGoogleAds = async function (limit, onProgress) {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const cards = () => document.querySelectorAll("creative-preview");

  // Wait for the first ads to appear
  for (const end = Date.now() + 30000; !cards().length; ) {
    if (Date.now() > end) throw new Error(/no ads|0 ads/i.test(document.body.innerText) ? "Google shows no ads for this link." : "No ads appeared on the page. Check the link, or open it to see if Google shows ads for it.");
    await sleep(500);
  }
  // A website search first shows a short preview with a "See all ads" button
  const more = [...document.querySelectorAll("material-button, [role=button], a, button")].find(b => /^see all ads$/i.test((b.innerText || "").trim()));
  if (more) { more.click(); await sleep(2500); }

  const totalText = (document.body.innerText.match(/~?\s?[\d.,]+\s?[KkMm]?\+?\s+ads?\b/) || [""])[0].trim();

  // Read every card on screen into a list keyed by ad ID (the page can show the same ad twice)
  const found = new Map();
  const readCards = () => {
    for (const c of cards()) {
      const a = c.querySelector("a[href*='/creative/']");
      const href = a ? new URL(a.getAttribute("href"), location.origin).href : "";
      const m = href.match(/\/advertiser\/(AR\d+)\/creative\/(CR\d+)/);
      if (!m || found.has(m[2])) continue;
      const img = [...c.querySelectorAll("img")].map(i => i.src).find(s => /^https:\/\/[^/]*googlesyndication\.com\//.test(s)) || "";
      // The card's text includes icon names such as "hide_image" or "videocam"; skip those
      const name = (c.innerText || "").split("\n").map(t => t.trim()).find(t => t && !/^[a-z_]+$/.test(t) && !/^verified$/i.test(t)) || "";
      found.set(m[2], {
        advertiserId: m[1], creativeId: m[2], link: href, image: img, advertiser: name,
        video: !!c.querySelector("[icon='videocam']"), hidden: !img,
      });
    }
  };
  let last = 0, still = 0;
  for (;;) {
    readCards();
    const n = found.size;
    onProgress(Math.min(n, limit));
    if (n >= limit) break;
    if (n === last) { if (++still >= 10) break; } else { still = 0; last = n; }
    // The page loads more when it sees scrolling near the end; a jump straight to the bottom isn't enough,
    // so go back up a little and down again, like a person scrolling
    window.scrollBy(0, -900);
    await sleep(250);
    window.scrollTo(0, document.documentElement.scrollHeight);
    await sleep(1300);
  }
  const ads = [...found.values()].slice(0, limit);
  const params = new URLSearchParams(location.search);
  return { total: totalText, format: params.get("format") || "", region: params.get("region") || "", ads };
};
