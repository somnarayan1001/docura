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

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  const job = msg && msg.type === "getAd" ? getAd(String(msg.id)).then(ad => ({ ok: true, ad }))
    : msg && msg.type === "download" ? download(msg).then(r => ({ ok: true, ...r }))
    : msg && msg.type === "ping" ? Promise.resolve({ ok: true, version: chrome.runtime.getManifest().version })
    : null;
  if (!job) return false;
  job.catch(e => ({ ok: false, error: e.message || String(e) })).then(reply);
  return true; // reply comes later
});
