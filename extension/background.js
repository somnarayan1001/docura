// Docura Ad Downloader: opens Ad Library pages in a background tab to read an ad, and saves its files.
// Everything happens in this browser. Nothing is sent anywhere except the normal requests to Facebook.

const LIBRARY = "https://www.facebook.com/ads/library/?id=";

function waitForLoad(tabId, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => { done(); reject(new Error("Facebook took too long to load the ad.")); }, ms);
    const listener = (id, info) => { if (id === tabId && info.status === "complete") { done(); resolve(); } };
    const done = () => { clearTimeout(timer); chrome.tabs.onUpdated.removeListener(listener); };
    chrome.tabs.onUpdated.addListener(listener);
    chrome.tabs.get(tabId).then(t => { if (t.status === "complete") { done(); resolve(); } }).catch(() => {});
  });
}

async function getAd(id) {
  if (!/^\d{5,25}$/.test(id)) throw new Error("That isn't a Library ID.");
  const tab = await chrome.tabs.create({ url: LIBRARY + id, active: false });
  try {
    await waitForLoad(tab.id, 45000);
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["extract.js"] });
    const [res] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: async adId => {
        const ad = await self.docuraAd.wait(adId, 20000);
        if (ad) ad.text = self.docuraAd.text(ad);
        return { ad, login: !ad && /\/login|checkpoint/.test(location.pathname) };
      },
      args: [id],
    });
    const r = res && res.result;
    if (r && r.ad) return r.ad;
    throw new Error(r && r.login ? "Facebook asked to log in. Log in to Facebook in this browser, then try again." : "Couldn't find that ad. Check the link, or open it on Facebook to see if it still exists.");
  } finally {
    chrome.tabs.remove(tab.id).catch(() => {});
  }
}

const clean = s => String(s || "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
const allowed = url => { try { const u = new URL(url); return u.protocol === "https:" && /(^|\.)fbcdn\.net$/.test(u.hostname); } catch (_) { return false; } };

// files: [{ url, name }]; text: optional ad details saved as a .txt file
async function download({ id, page, files = [], text }) {
  if (!/^\d{5,25}$/.test(String(id))) throw new Error("Missing Library ID.");
  const folder = "Docura ads/" + (clean(page) ? clean(page) + " - " : "") + id + "/";
  let count = 0;
  for (const f of files) {
    if (!allowed(f.url)) continue; // only Facebook's own media servers
    await chrome.downloads.download({ url: f.url, filename: folder + clean(f.name), conflictAction: "uniquify" });
    count++;
  }
  if (text) {
    await chrome.downloads.download({ url: "data:text/plain;charset=utf-8," + encodeURIComponent("﻿" + text), filename: folder + "ad-details.txt", conflictAction: "uniquify" });
    count++;
  }
  return { count, folder };
}

// Google Ads Transparency Center: open the link in a tab, let google.js scroll it and read the ad cards.
// The tab is shown while it scrolls, because browsers pause pages in hidden tabs.
async function collectGoogle(url, limit, sender) {
  let u;
  try { u = new URL(url); } catch (_) { throw new Error("That isn't a link."); }
  if (u.protocol !== "https:" || u.hostname !== "adstransparency.google.com") throw new Error("Use a link from adstransparency.google.com.");
  limit = Math.max(1, Math.min(5000, Number(limit) || 40));
  const from = sender && sender.tab;
  const tab = await chrome.tabs.create({ url: u.href, active: true, index: from ? from.index + 1 : undefined, windowId: from ? from.windowId : undefined });
  const progress = n => from && chrome.tabs.sendMessage(from.id, { docuraProgress: true, n, limit }).catch(() => {});
  const listener = (m, s) => { if (s.tab && s.tab.id === tab.id && m && m.type === "googleProgress") progress(m.n); };
  chrome.runtime.onMessage.addListener(listener);
  try {
    await waitForLoad(tab.id, 45000);
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["google.js"] });
    const [res] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: async lim => {
        try {
          const data = await self.docuraCollectGoogleAds(lim, n => chrome.runtime.sendMessage({ type: "googleProgress", n }).catch(() => {}));
          return { ok: true, data };
        } catch (e) { return { ok: false, error: e.message || String(e) }; }
      },
      args: [limit],
    });
    const r = res && res.result;
    if (!r) throw new Error("The Transparency Center page closed before it finished.");
    if (!r.ok) throw new Error(r.error);
    return r.data;
  } finally {
    chrome.runtime.onMessage.removeListener(listener);
    chrome.tabs.remove(tab.id).catch(() => {});
    if (from) chrome.tabs.update(from.id, { active: true }).catch(() => {});
  }
}

// An ad picture for Docura to read. Ad blockers often block this server for web pages, but not for this extension.
async function googleImage(url) {
  let u;
  try { u = new URL(url); } catch (_) { throw new Error("Bad picture link."); }
  if (u.protocol !== "https:" || !/(^|\.)googlesyndication\.com$/.test(u.hostname)) throw new Error("Only Google ad pictures can be fetched.");
  const r = await fetch(u.href, { credentials: "omit" });
  if (!r.ok) throw new Error("Google didn't send the picture (" + r.status + ").");
  const type = r.headers.get("content-type") || "image/png";
  const bytes = new Uint8Array(await r.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return "data:" + type + ";base64," + btoa(bin);
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const job = msg && msg.type === "getAd" ? getAd(String(msg.id)).then(ad => ({ ok: true, ad }))
    : msg && msg.type === "googleImage" ? googleImage(String(msg.url || "")).then(dataUrl => ({ ok: true, dataUrl }))
    : msg && msg.type === "googleAds" ? collectGoogle(String(msg.url || ""), msg.limit, sender).then(data => ({ ok: true, data }))
    : msg && msg.type === "download" ? download(msg).then(r => ({ ok: true, ...r }))
    : msg && msg.type === "ping" ? Promise.resolve({ ok: true, version: chrome.runtime.getManifest().version })
    : null;
  if (!job) return false;
  job.catch(e => ({ ok: false, error: e.message || String(e) })).then(reply);
  return true; // reply comes later
});
