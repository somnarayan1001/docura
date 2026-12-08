// Adds a "Download" button next to each "Library ID" in Meta's Ad Library, and a panel to choose what to save.
(() => {
  const MARK = "data-docura-ad";

  // ---------- panel ----------
  let host, root;
  function panel() {
    if (host && host.isConnected) return root;
    host = document.createElement("div");
    host.style.cssText = "all:initial;position:fixed;top:16px;right:16px;z-index:2147483647";
    root = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = `
      .box{width:340px;max-height:calc(100vh - 32px);overflow:auto;background:#12152a;color:#eef0fb;border:1px solid #2e3360;border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.45);font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;padding:14px}
      .head{display:flex;align-items:center;gap:8px;margin-bottom:10px}
      .head b{flex:1;font-size:15px}
      .x{all:unset;cursor:pointer;width:28px;height:28px;display:grid;place-items:center;border-radius:8px;color:#a9aed0;font-size:18px}
      .x:hover{background:#22264a;color:#fff}
      .meta{color:#a9aed0;font-size:12.5px;margin-bottom:8px}
      img{display:block;width:100%;max-height:200px;object-fit:contain;background:#0a0c16;border-radius:10px;margin-bottom:10px}
      .btns{display:flex;flex-wrap:wrap;gap:6px}
      button.b{all:unset;cursor:pointer;padding:7px 12px;border-radius:10px;background:#22264a;border:1px solid #363c70;font-size:13px}
      button.b:hover{border-color:#8a72f8}
      button.p{background:linear-gradient(90deg,#7b6ef6,#5b7cfa);border-color:transparent;font-weight:600;width:100%;text-align:center;box-sizing:border-box;margin-top:10px;padding:9px}
      button:disabled{opacity:.6;cursor:default}
      .msg{margin-top:10px;font-size:13px;color:#a9aed0}
      .err{color:#ff8a8a}
      .spin{display:inline-block;width:14px;height:14px;border:2px solid #5b6090;border-top-color:#a99bff;border-radius:50%;animation:s 1s linear infinite;vertical-align:-2px;margin-right:6px}
      @keyframes s{to{transform:rotate(360deg)}}
      @media (prefers-reduced-motion: reduce){.spin{animation:none}}
    `;
    root.append(style);
    document.documentElement.append(host);
    return root;
  }
  const h = (tag, props = {}, kids = []) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) k === "text" ? n.textContent = v : k.startsWith("on") ? n.addEventListener(k.slice(2), v) : n.setAttribute(k, v);
    for (const c of [].concat(kids)) if (c != null) n.append(c);
    return n;
  };
  function show(children) {
    const r = panel();
    r.querySelector(".box")?.remove();
    r.append(h("div", { class: "box" }, [
      h("div", { class: "head" }, [h("b", { text: "Docura · Save ad" }), h("button", { class: "x", title: "Close", "aria-label": "Close", text: "×", onclick: () => host.remove() })]),
      ...children,
    ]));
  }
  const send = msg => chrome.runtime.sendMessage(msg).catch(e => ({ ok: false, error: "The extension was updated or reloaded. Refresh this page and try again." }));
  const fileName = (ad, m) => m.label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "." + m.ext;

  async function save(ad, files, withText, btn, msg) {
    btn.disabled = true;
    msg.className = "msg"; msg.replaceChildren(h("span", { class: "spin" }), "Saving…");
    const r = await send({ type: "download", id: ad.id, page: ad.page, files: files.map(m => ({ url: m.url, name: fileName(ad, m) })), text: withText ? self.docuraAd.text(ad) : "" });
    btn.disabled = false;
    msg.className = r.ok ? "msg" : "msg err";
    msg.textContent = r.ok ? `Saved ${r.count} file${r.count === 1 ? "" : "s"} to Downloads/${r.folder}` : r.error;
  }

  function showAd(ad) {
    const msg = h("div", { class: "msg" });
    const real = ad.media.filter(m => m.kind !== "cover");
    const btns = ad.media.map(m => {
      const b = h("button", { class: "b", text: "⬇ " + m.label });
      b.onclick = () => save(ad, [m], false, b, msg);
      return b;
    });
    const textBtn = h("button", { class: "b", text: "⬇ Ad text (.txt)" });
    textBtn.onclick = () => save(ad, [], true, textBtn, msg);
    const all = h("button", { class: "b p", text: "Download all" + (real.length ? ` (${real.length + 1} files)` : "") });
    all.onclick = () => save(ad, real, true, all, msg);
    show([
      h("div", { class: "meta", text: [ad.page, "Library ID " + ad.id, ad.start && "since " + ad.start].filter(Boolean).join(" · ") }),
      ad.preview ? h("img", { src: ad.preview, alt: "" }) : null,
      real.length ? null : h("div", { class: "msg", text: "No video or image was found for this ad. You can still save its text." }),
      h("div", { class: "btns" }, [...btns, textBtn]),
      all,
      msg,
    ]);
  }

  async function open(id) {
    show([h("div", { class: "msg" }, [h("span", { class: "spin" }), "Finding the ad's files…"])]);
    let ad = self.docuraAd.one(id);
    if (!ad) { // ads loaded while scrolling aren't in the page data; read them from their own page
      const r = await send({ type: "getAd", id });
      if (!r.ok) return show([h("div", { class: "msg err", text: r.error })]);
      ad = r.ad;
    }
    showAd(ad);
  }

  // ---------- buttons next to each Library ID ----------
  function scan() {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const found = [];
    for (let n; (n = walker.nextNode());) {
      const m = n.nodeValue.length < 60 && n.nodeValue.match(/ID[:：]\s*(\d{8,25})\s*$/);
      if (m && n.parentElement && !n.parentElement.hasAttribute(MARK) && !n.parentElement.closest("[" + MARK + "]")) found.push([n.parentElement, m[1]]);
    }
    for (const [elm, id] of found) {
      elm.setAttribute(MARK, id);
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = "⬇ Download";
      b.title = "Save this ad's video, images and text (Docura)";
      b.style.cssText = "all:unset;cursor:pointer;margin-left:8px;padding:2px 10px;border-radius:999px;background:linear-gradient(90deg,#7b6ef6,#5b7cfa);color:#fff;font:600 12px system-ui,sans-serif;vertical-align:1px";
      b.addEventListener("click", e => { e.preventDefault(); e.stopPropagation(); open(id); });
      elm.append(b);
    }
  }
  let queued = false;
  new MutationObserver(() => { if (!queued) { queued = true; setTimeout(() => { queued = false; scan(); }, 800); } })
    .observe(document.body, { childList: true, subtree: true });
  scan();
})();
