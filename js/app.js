(() => {
  document.addEventListener("contextmenu", e => { if (e.target.closest("img,video,figure")) e.preventDefault(); });
  document.addEventListener("dragstart", e => { if (e.target.closest("img,video")) e.preventDefault(); });
  const LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);
  const P = window.PROJECTS.filter(p => !p.hidden || LOCAL), ME = window.PLAYER;   // hidden: true = draft; only visible in the local preview
  const $ = (s, r = document) => r.querySelector(s);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const linkify = h => h.replace(/\b(?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:app|com|kr|io|ai|net|org)(?:\/[^\s<]*)?/gi, u => `<a href="${/^https?:/i.test(u) ? u : "https://" + u}" target="_blank" rel="noopener">${u}</a>`);   // bare web addresses in a description become links

  /* intro + about */
  $("#bio").textContent = ME.bio;
  const em = t => esc(t).replace(/\[([^\]]+)\]/g, "<em>$1</em>");   // [text] = pink emphasis
  if (ME.heroLine) $("#hero-line").innerHTML = em(ME.heroLine);
  if (ME.aboutLine) $("#about-line").innerHTML = em(ME.aboutLine);
  $("#bio2").textContent = ME.bio2 || "";
  $("#facts").innerHTML =
    `<dt>Focus</dt><dd>${esc(ME.focus)}</dd>` +
    `<dt>Education</dt><dd>${ME.education.map(esc).join("<br>")}</dd>` +
    `<dt>Fields</dt><dd class="chips">${[...new Set(P.flatMap(p => p.cats))].map(c => `<span class="chip">${esc(c)}</span>`).join("")}</dd>`;
  $("#xp").innerHTML = ME.quests.map(q => `<li><b>${esc(q[0])}</b><span><strong>${esc(q[1])}</strong><small>${esc(q[2])}</small></span></li>`).join("");
  $("#aw").innerHTML = ME.trophies.map(t => `<li><b>${esc(t[0])}</b><span><strong>${esc(t[1])}</strong></span></li>`).join("");
  $("#mail").href = $("#mail2").href = "mailto:" + ME.email; $("#mail2").textContent = ME.email;
  $("#ig").href = "https://instagram.com/" + ME.instagram;

  /* work */
  function cover(p, i) {
    const ph = el("div", "ph", esc(p.title));
    if (!p.cover) return ph;
    const img = new Image(); img.alt = ""; img.loading = "lazy";
    if (p.coverFit === "contain") img.className = "contain";
    if (p.coverPos) img.style.objectPosition = p.coverPos;
    img.onerror = () => img.replaceWith(ph); img.onload = () => (p.coverOk = true); img.src = p.cover; return img;
  }
  let cat = "All";
  const cats = ["All", ...new Set(P.flatMap(p => p.cats))];
  function press(p) {                                     // related articles: open in a new tab
    const ls = (p.links || []).filter(l => /^https?:\/\//i.test(l.url || ""));
    return ls.length ? `<dt>${esc(p.linksTitle || "Press")}</dt><dd class="press">${ls.map(l => `<a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label || l.url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0])} ↗</a>`).join("")}</dd>` : "";
  }
  (function strip() {                                      // pink announcement bar under the nav (edit page → 프로필 → 띠배너)
    const s = ME.strip; if (!s || !s.on || !s.text) return;
    const bar = el("a", "strip"); bar.href = s.link || "#work";
    if (/^https?:/i.test(bar.getAttribute("href"))) { bar.target = "_blank"; bar.rel = "noopener"; }
    bar.innerHTML = `<b>${esc(s.text)}</b>${s.btn ? `<span>${esc(s.btn)}</span>` : ""}`;
    document.body.classList.add("has-strip"); document.querySelector(".nav").after(bar);
  })();
  let featTimer = 0;
  function renderFeature() {                             // projects marked featured:true share one wide banner above the grid and slide in turn
    const fs = P.filter(q => q.featured), box = $("#feature"); box.innerHTML = ""; clearInterval(featTimer);
    if (!fs.length) return;
    const head = el("div", "sec-head", "<h2></h2>"), h2 = head.querySelector("h2");   // same header style as "Selected work"
    const wrap = el("div", "fslider rv"), track = el("div", "ftrack"), dots = el("div", "fdots");
    fs.forEach((p, k) => {
      const a = el("a", "feature"); a.href = "#/work/" + p.slug;
      const src = p.banner || p.cover;
      if (src) {
        const im = new Image(); im.alt = ""; im.draggable = false; im.onerror = () => im.remove(); im.src = src; a.append(im);
        a.onmousemove = e => { const r = a.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; im.style.transform = `scale(1.035) translate(${(-x * 0.9).toFixed(2)}%,${(-y * 0.9).toFixed(2)}%)`; };
        a.onmouseleave = () => (im.style.transform = "");
      }
      a.append(el("i", "sheen"));
      a.append(el("div", "ft", `<h3>${esc(p.title)}</h3><p>${esc(p.sub || "")}</p><span class="more">View project →</span>`),
        el("span", "fd", `${esc(p.cats.join(" · "))}<br>${esc(p.date)}`));
      track.append(a);
      const d = el("button"); d.setAttribute("aria-label", "Show " + p.title); d.onclick = () => { go(k); start(); }; dots.append(d);
    });
    let cur = 0;
    const go = k => {
      cur = (k + fs.length) % fs.length; track.style.transform = `translateX(${-cur * 100}%)`;
      h2.textContent = fs[cur].live ? "Try it live" : "Latest";
      [...dots.children].forEach((d, n) => d.classList.toggle("on", n === cur));
      [...track.children].forEach((s, n) => { s.tabIndex = n === cur ? 0 : -1; s.setAttribute("aria-hidden", n !== cur); });
    };
    const start = () => { clearInterval(featTimer); if (fs.length > 1 && !matchMedia("(prefers-reduced-motion:reduce)").matches) featTimer = setInterval(() => go(cur + 1), 5500); };
    wrap.onmouseenter = () => clearInterval(featTimer); wrap.onmouseleave = start;
    wrap.append(track); if (fs.length > 1) wrap.append(dots);
    box.append(head, wrap); go(0); start();
  }
  function renderWork() {
    const f = $("#filters"); f.innerHTML = "";
    cats.forEach(c => { const b = el("button", "", esc(c)); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", c === cat); b.onclick = () => { cat = c; renderWork(); }; f.append(b); });
    const g = $("#cards"); g.innerHTML = "";
    P.forEach((p, i) => {
      if (cat !== "All" && !p.cats.includes(cat)) return;
      const a = el("a", "card rv"); a.href = "#/work/" + p.slug;
      const th = el("div", "thumb"); th.append(cover(p, i));
      if (p.ribbon) { th.classList.add("has-ribbon"); th.append(el("span", "ribbon", esc(p.ribbon))); }   // pink strip across the top of the thumbnail
      if (p.live) th.append(el("span", "tag", "Try it live"));
      const logos = (p.logos || []).concat(p.logo ? [p.logo] : []).map(l => (typeof l === "string" ? { src: l, pos: "tr" } : l)), corner = {};
      for (const l of logos) {                             // each logo sits in the corner chosen for it
        const pos = /^(tl|tr|bl|br)$/.test(l.pos) ? l.pos : "tr";
        const lg = corner[pos] || (corner[pos] = th.appendChild(el("span", "clogo " + pos + (p.logoColor ? " color" : "") + (pos === "tl" && (p.live || p.hidden) ? " low" : ""))));
        const li = new Image(); li.src = l.src; li.alt = p.client || "client"; li.draggable = false; li.onerror = () => { li.remove(); if (!lg.children.length) lg.remove(); }; lg.append(li);
      }
      if (p.hidden) th.append(el("span", "tag", "Draft · 비공개"));
      a.append(th, el("div", "meta", `<h3>${esc(p.title)}</h3><span class="cats">${esc(p.cats.join(" · "))}<br>${esc(p.date)}</span>`));
      g.append(a);
    });
    watch();
  }

  /* detail sheet */
  function openSheet(slug) {
    const i = P.findIndex(p => p.slug === slug), s = $("#sheet");
    if (i < 0) { s.hidden = true; s.querySelectorAll("iframe,video").forEach(x => x.remove()); document.body.style.overflow = ""; return; }
    const p = P[i], nx = P[(i + 1) % P.length], bn = p.banner || (p.coverFit !== "contain" && p.coverOk ? p.cover : "");
    s.innerHTML = `
      <div class="sheet-bar"><a href="#work">← All work</a><span>${String(i + 1).padStart(2, "0")} / ${String(P.length).padStart(2, "0")}</span></div>
      ${bn ? `<div class="sheet-banner" style="background-image:url('${esc(bn)}')"></div>` : ""}
      <div class="sheet-in${bn ? " has-banner" : ""}">
        <p class="label">${esc(p.sub)}</p>
        <h1>${esc(p.title)}</h1>
        <div class="sheet-top">
          <p class="desc">${linkify(esc(p.desc))}</p>
          <dl class="kv"><dt>Date</dt><dd>${esc(p.date)}</dd><dt>Field</dt><dd class="chips">${p.cats.map(c => `<span class="chip">${esc(c)}</span>`).join("")}</dd>${p.client ? `<dt>Client</dt><dd>${esc(p.client)}</dd>` : ""}${p.team ? `<dt>Team</dt><dd>${esc(p.team)}</dd>` : ""}${p.role ? `<dt>Role</dt><dd>${esc(p.role)}</dd>` : ""}${p.tools ? `<dt>Tools</dt><dd>${esc(p.tools)}</dd>` : ""}${press(p)}</dl>
        </div>
        ${p.fan && (p.fan.cards || []).length ? `<div class="fan-wrap${p.fan.stage ? " staged" : ""}${(p.fan.backs || []).length ? " flips" : ""}">${p.fan.stage ? `<div class="marq" aria-hidden="true"><div class="marq-in">${(p.fan.stage.letters || []).map(([src, x, y, w, sx], k) => `<span class="ml" style="--k:${k};--x:${x};--y:${y};--lw:${w};--sx:${sx * 100}%"><img src="${esc(src)}" alt="" draggable="false"></span>`).join("")}</div></div>` : ""}<button class="fan" aria-expanded="false" aria-label="카드 펼치기">${p.fan.stage ? `<i class="spot"><i class="b2"></i><i class="b1"></i><i class="b3"></i></i>` : ""}${(p.fan.mice || []).map((m, k) => `<img class="fm fm${k}" src="${esc(m)}" alt="" draggable="false">`).join("")}${p.fan.cards.map((c, i) => `<span class="fc" style="--i:${i};--n:${p.fan.cards.length}"><img src="${esc(c)}" alt="" draggable="false">${(p.fan.backs || [])[i] ? `<span class="fb"><span class="fb-in"><b>${esc(p.fan.backs[i][0])}</b><span>${esc(p.fan.backs[i][1])}</span></span></span>` : ""}</span>`).join("")}${p.fan.hand ? `<img class="fh" src="${esc(p.fan.hand)}" alt="" draggable="false">` : ""}</button><p class="fan-hint">카드를 눌러 펼쳐 보세요</p></div>` : ""}
        ${!p.fan && (p.stickers || []).length ? `<div class="stickers">${p.stickers.map(s => `<img src="${esc(s)}" alt="" loading="lazy" draggable="false">`).join("")}</div>` : ""}
        ${p.storyText || p.storyTraits ? `<section class="story"><div class="sec-head"><h2>Story</h2>${p.storyWorld ? `<span class="num">${esc(p.storyWorld)}</span>` : ""}</div>
          <div class="story-in"><div>${p.storyQuote ? `<p class="quote">${esc(p.storyQuote)}</p>` : ""}${(p.storyText || "").split(/\n+/).filter(Boolean).map(t => `<p>${esc(t)}</p>`).join("")}</div>
          <dl class="kv">${(p.storyTraits || "").split(/\n+/).map(l => l.split("|")).filter(x => x.length > 1).map(x => `<dt>${esc(x[0].trim())}</dt><dd>${esc(x.slice(1).join("|").trim())}</dd>`).join("")}</dl></div></section>` : ""}
        ${p.live ? (/^https?:/i.test(p.live) ? `<div class="embed${p.liveAuto ? " auto" : ""}" data-src="${esc(p.live)}"${p.cover ? ` style="background-image:url('${esc(p.cover)}')"` : ""}>${p.liveAuto ? "" : `<button class="embed-go"><b>▶ ${esc(p.liveBtn || "데모 시작")}</b><span>${esc(p.liveText || "")}</span></button>`}</div><p class="embed-note"><a href="${esc(p.live)}" target="_blank" rel="noopener">새 탭에서 크게 열기 ↗</a></p>` : `<div class="live-head"><div><h3>${esc(p.liveText || "춤추는 세이아를 보거나, 웹캠으로 직접 움직여 보세요.")}</h3><p>아래 화면에서 바로 테스트해 보세요. 세이아는 지금 실시간으로 움직이고 있습니다. Dance를 누르면 춤을 추고, Use my camera를 누르면 표정과 고개, 팔, 손가락을 따라 합니다. 카메라 영상은 브라우저 안에서만 처리되고 어디에도 전송되지 않습니다.</p></div><a class="btn" href="${esc(p.live)}">전체 화면으로 해보기 →</a></div>
        <div class="embed auto" data-src="${esc(p.live)}?embed=1&v=1794827851" data-allow="camera" style="background-image:url('${esc(p.liveBg || p.banner || p.cover || "")}')"><span class="embed-load">Loading SEIA…</span></div>
        ${p.demoVideo ? `<figure class="demo-fig"><video class="demo" data-src="${esc(p.demoVideo)}" muted loop playsinline disablepictureinpicture preload="none"></video><figcaption>웹캠 체험 녹화 — 표정, 고개, 손을 따라 하는 모습</figcaption></figure>` : ""}`) : ""}
        ${p.planNotes ? `<section class="story plan"><div class="sec-head"><h2>${esc(p.planTitle || "Planning")}</h2>${p.planLabel ? `<span class="num">${esc(p.planLabel)}</span>` : ""}</div>
          <dl class="kv">${p.planNotes.split(/\n+/).map(l => l.split("|")).filter(x => x.length > 1).map(x => `<dt>${esc(x[0].trim())}</dt><dd>${esc(x.slice(1).join("|").trim())}</dd>`).join("")}</dl></section>` : ""}
        ${(p.reels || []).length ? `<div class="sec-head reels-head"><h2>Reels</h2><span class="num">${p.reels.length} clips</span></div><div class="reels" id="reels"></div>` : ""}
        <div class="gal${p.narrow ? " narrow" : ""}${p.stack ? " stack" : ""}" id="gal"></div>
        ${(p.pairImages || []).length ? `<div class="pair">${p.pairImages.map(s => `<figure><img src="${esc(s)}" alt="" loading="lazy" draggable="false"></figure>`).join("")}</div>` : ""}
        ${p.process ? `<section class="proc"><div class="sec-head"><h2>Workflow</h2><span class="num">${p.process.length} steps</span></div><ol>${p.process.map((s, k) => `<li><span class="n">${String(k + 1).padStart(2, "0")}</span><div><h3>${esc(s.t)}</h3><p>${esc(s.d)}</p>${s.prompt ? `<div class="prompt"><span>Prompt</span>${esc(s.prompt)}</div>` : ""}${s.img ? `<img loading="lazy" src="${esc(s.img)}" alt="${esc(s.t)}" onerror="this.remove()">` : ""}${(s.imgs || []).length ? `<div class="thumbs">${s.imgs.map(u => `<img loading="lazy" draggable="false" src="${esc(u)}" alt="${esc(s.t)}" onerror="this.remove()">`).join("")}</div>` : ""}</div></li>`).join("")}</ol></section>` : ""}
        <div class="next"><span>Next project</span><a href="#/work/${nx.slug}">${esc(nx.title)} →</a></div>
      </div>`;
    s.querySelectorAll(".thumbs img").forEach(t => (t.onclick = () => { const z = el("div", "zoom"), zi = new Image(); zi.src = t.src; zi.draggable = false; z.append(zi); z.onclick = () => z.remove(); s.append(z); }));
    const tile = p.fan && p.fan.stage && p.fan.stage.tile;          // a project can tint its own page with a faint repeat of its poster
    s.classList.toggle("themed", !!tile); tile ? s.style.setProperty("--tile", `url("${new URL(tile, document.baseURI).href}")`) : s.style.removeProperty("--tile");
    s.querySelectorAll(".fan-wrap.staged").forEach(w => {            // title letters drop on their strings, then the spotlight snaps on
      if (!("IntersectionObserver" in window)) return w.classList.add("play");
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { w.classList.add("play"); io.disconnect(); } }), { root: s, threshold: .35 });
      io.observe(w);
    });
    s.querySelectorAll(".fan").forEach(f => (f.onclick = e => {
      const c = e.target.closest(".fc"), hint = f.parentNode.querySelector(".fan-hint"), flips = f.parentNode.classList.contains("flips");
      if (f.classList.contains("open") && c && c.querySelector(".fb")) {          // spread out: a card turns over to show the first line of its story
        const on = !c.classList.contains("flip"); f.querySelectorAll(".fc.flip").forEach(x => x.classList.remove("flip")); c.classList.toggle("flip", on); return;
      }
      const o = f.classList.toggle("open"); f.setAttribute("aria-expanded", o); f.parentNode.classList.toggle("open", o);
      if (!o) f.querySelectorAll(".fc.flip").forEach(x => x.classList.remove("flip"));
      if (hint && flips) hint.textContent = o ? "카드를 누르면 뒤집힙니다" : "카드를 눌러 펼쳐 보세요";
    }));
    (p.fan && p.fan.eggs || []).forEach(([sel, src, css]) => {     // a few paper mice stuck around the page; they run off when touched
      const host = s.querySelector(sel); if (!host) return;
      const m = el("img", "egg"); m.src = src; m.alt = ""; m.draggable = false; m.style.cssText = css;
      m.onmouseenter = m.onclick = () => m.classList.add("gone");
      host.style.position = "relative"; host.append(m);
    });
    s.querySelectorAll(".embed").forEach(box => {
      const start = () => {
        const f = el("iframe"); f.src = box.dataset.src; f.allow = (box.dataset.allow ? box.dataset.allow + "; " : "") + "xr-spatial-tracking; fullscreen; gamepad"; f.allowFullscreen = true; f.title = "Live demo";
        f.onload = () => box.classList.add("on"); box.append(f);
        box.querySelector(".embed-go")?.remove();
      };
      if (box.classList.contains("auto")) setTimeout(start, 350);          // our own avatar page: alive as soon as the project opens
      else box.querySelector(".embed-go").onclick = () => { start(); box.classList.add("on"); };   // outside demos load only when asked for
    });
    s.querySelectorAll("video.demo").forEach(v => {          // the recording only decodes while it is on screen
      new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause(); }), { root: s, threshold: 0.35 }).observe(v);
    });
    const gal = $("#gal");
    const player = (src, cls, poster) => {      // own minimal player: play/pause, seek bar, sound — no time, no fullscreen, no download button
      const f = el("figure", "vid " + cls), v = el("video");
      v.playsInline = true; v.preload = poster ? "none" : "metadata"; v.disablePictureInPicture = true; v.setAttribute("controlsList", "nodownload nofullscreen noremoteplayback");
      v.src = poster ? src : src + "#t=0.1"; v.onerror = () => f.remove(); if (poster) v.poster = poster;   // no black frame before play
      const play = el("button", "vplay"), bar = el("div", "vbar"), fill = el("i"), snd = el("button", "vsnd", "Sound on");
      play.setAttribute("aria-label", "Play / pause"); bar.append(fill);
      const toggle = () => { if (v.paused) { s.querySelectorAll("video").forEach(o => o !== v && o.pause()); v.play(); } else v.pause(); };
      v.onclick = play.onclick = toggle;
      v.onplay = () => f.classList.add("on"); v.onpause = v.onended = () => f.classList.remove("on");
      v.ontimeupdate = () => (fill.style.width = (v.currentTime / (v.duration || 1)) * 100 + "%");
      bar.onclick = e => { const r = bar.getBoundingClientRect(); v.currentTime = ((e.clientX - r.left) / r.width) * (v.duration || 0); };
      snd.onclick = () => { v.muted = !v.muted; snd.textContent = v.muted ? "Sound off" : "Sound on"; };
      f.append(v, play, bar, snd); return f;
    };
    (p.videos || (p.video ? [p.video] : [])).forEach((src, k) => gal.append(player(src, p.compact && k ? "half" : "wide", !k && p.cover ? p.cover : "")));
    (p.reels || []).forEach(src => $("#reels").append(player(src, "reel", src.replace(/\.mp4$/i, ".jpg"))));
    let smrow = null;          // small tiles share one full-width row, so they line up with the rows above and below
    (p.images || []).forEach((src, k) => {
      const sm = (p.smallImages || []).includes(src);
      const f = el("figure", p.tallImages ? "tall" : p.compact ? "tile" : sm ? "sm" : "");
      const im = new Image(); im.alt = `${p.title} — image ${k + 1}`; im.draggable = false; if (p.stack && k > 1) im.loading = "lazy"; im.onerror = () => f.remove();
      im.onload = () => { if (p.tallImages || p.stack) return; if (im.naturalHeight > im.naturalWidth * 2.5) { f.classList.remove("tile"); f.classList.add("long"); } else if (!p.compact && !sm && im.naturalWidth > im.naturalHeight * 1.15) f.classList.add("wide"); };   // landscape fills the row, portrait sits two-up
      im.src = src;
      if (p.compact || sm) f.onclick = () => { if (!f.classList.contains("tile") && !sm) return; const z = el("div", "zoom"), zi = new Image(); zi.src = src; zi.draggable = false; z.append(zi); z.onclick = () => z.remove(); s.append(z); };
      f.append(im);
      if (sm) { if (!smrow) { smrow = el("div", "smrow"); gal.append(smrow); } smrow.append(f); smrow.style.setProperty("--n", smrow.children.length); } else gal.append(f);
    });
    if (!(p.videos || []).length && !p.video && !(p.images || []).length) gal.append(el("div", "soon", "Images coming soon"));
    s.hidden = false; s.scrollTop = 0; document.body.style.overflow = "hidden";
  }
  function route() {
    const m = location.hash.match(/^#\/work\/(.+)$/);
    if (m) openSheet(decodeURIComponent(m[1]));
    else { $("#sheet").hidden = true; $("#sheet").querySelectorAll("iframe,video").forEach(x => x.remove()); document.body.style.overflow = ""; }
  }
  addEventListener("hashchange", route);
  addEventListener("keydown", e => { if (e.key === "Escape" && !$("#sheet").hidden) location.hash = "#work"; });

  /* reveal on scroll */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 });
  function watch() { document.querySelectorAll(".rv:not(.in)").forEach(n => io.observe(n)); }
  document.querySelectorAll(".sec-head,.statement,.kv,.rows li,.contact").forEach(n => n.classList.add("rv"));

  renderFeature(); renderWork(); route();
})();
