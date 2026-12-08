// Lets the Docura page talk to this extension through window.postMessage.
// Only Docura's own addresses (and localhost for testing) load this script; see manifest.json.
(() => {
  const version = chrome.runtime.getManifest().version;
  const post = data => window.postMessage({ source: "docura-ext", version, ...data }, location.origin);

  window.addEventListener("message", e => {
    if (e.source !== window || e.origin !== location.origin) return;
    const m = e.data;
    if (!m || m.source !== "docura" || !m.type) return;
    if (m.type === "ping") return post({ type: "ready" });
    if (m.type !== "getAd" && m.type !== "download" && m.type !== "googleAds" && m.type !== "googleImage") return;
    const { source, reqId, ...msg } = m;
    chrome.runtime.sendMessage(msg)
      .then(res => post({ type: "result", reqId, ...res }))
      .catch(err => post({ type: "result", reqId, ok: false, error: "The extension stopped responding. Reload this page and try again. (" + (err.message || err) + ")" }));
  });

  // Progress while the extension collects Google ads in another tab
  chrome.runtime.onMessage.addListener(m => { if (m && m.docuraProgress) post({ type: "progress", n: m.n, limit: m.limit }); });

  post({ type: "ready" });
})();
