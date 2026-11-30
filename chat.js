/* 지지율닷컴 실시간 익명 채팅 (플로팅 버튼 + 채팅창)
   서버 주소는 /chat-config.json 의 "ws" 값. 파일이 없거나 퍼가기 화면이면 아무것도 띄우지 않음. */
(function () {
  if (document.body.classList.contains("embed")) return;
  const LS = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  // 관리자 키: ggyul.com/#chatadmin=키 로 한 번 열면 이 브라우저에 저장
  const hm = location.hash.match(/^#chatadmin=([\w-]+)/);
  if (hm) { LS.set("ggyul_chat_admin", hm[1]); try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }

  fetch("/chat-config.json", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(c => { if (c && c.ws) start(c.ws); }).catch(() => {});

  const TAGS = [["무당층", "var(--ind)"], ["진보", "var(--dp)"], ["중도", "#7b5ea7"], ["보수", "var(--ppp)"]];
  const tcol = t => (TAGS.find(x => x[0] === t) || TAGS[0])[1];
  const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const hhmm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };

  function start(WS) {
    let uid = LS.get("ggyul_chat_uid");
    if (!uid) { uid = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + Date.now()).replace(/[^a-z0-9]/gi, ""); LS.set("ggyul_chat_uid", uid); }
    let tag = LS.get("ggyul_chat_tag"); if (!TAGS.some(x => x[0] === tag)) tag = "무당층";
    const adminKey = LS.get("ggyul_chat_admin") || "";

    const st = document.createElement("style");
    st.textContent = `
.gc-fab{position:fixed;right:16px;bottom:16px;z-index:60;display:flex;align-items:center;gap:7px;height:48px;padding:0 16px 0 13px;border:0;border-radius:999px;background:var(--ap);color:#fff;font:inherit;font-size:14px;font-weight:900;box-shadow:0 4px 16px rgba(0,0,0,.22);cursor:pointer}
.gc-fab svg{width:22px;height:22px;flex:0 0 auto}
.gc-fab .gc-n{font-size:11.5px;font-weight:700;background:rgba(255,255,255,.22);border-radius:999px;padding:2px 7px}
.gc-fab .gc-un{position:absolute;top:-4px;right:-2px;min-width:20px;height:20px;border-radius:10px;background:var(--ppp);color:#fff;font-size:11px;display:none;align-items:center;justify-content:center;padding:0 5px}
.gc-tease{position:fixed;right:16px;bottom:74px;z-index:60;max-width:min(280px,calc(100vw - 32px));background:var(--bg);color:var(--ink);border:1px solid var(--rule);border-radius:12px 12px 4px 12px;padding:8px 11px;font-size:13px;line-height:1.4;box-shadow:0 4px 16px rgba(0,0,0,.16);cursor:pointer;opacity:0;transform:translateY(6px);transition:opacity .25s,transform .25s;pointer-events:none}
.gc-tease.on{opacity:1;transform:none;pointer-events:auto}
.gc-tease b{font-size:11.5px;margin-right:5px}
.gc-tease span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-all}
.gc-panel{position:fixed;right:16px;bottom:16px;z-index:61;width:360px;height:min(560px,calc(100vh - 32px));background:var(--bg);color:var(--ink);border:1px solid var(--rule);border-radius:14px;box-shadow:0 10px 40px rgba(0,0,0,.25);display:none;flex-direction:column;overflow:hidden}
.gc-panel.on{display:flex}
@media (max-width:560px){.gc-panel{right:0;left:0;bottom:0;width:auto;height:min(78vh,calc(100vh - 40px));height:min(78dvh,calc(100dvh - 40px));border-radius:16px 16px 0 0;border-bottom:0}.gc-fab{right:12px;bottom:12px}}
.gc-hd{display:flex;align-items:center;gap:8px;padding:11px 12px 10px 14px;border-bottom:1px solid var(--rule)}
.gc-hd h4{margin:0;font-size:15px;font-weight:900;letter-spacing:-.3px}
.gc-hd .gc-on{font-size:12px;color:var(--ink3);display:inline-flex;align-items:center;gap:5px}
.gc-hd .gc-on i{width:7px;height:7px;border-radius:50%;background:#2fbf63;display:inline-block}
.gc-hd .gc-on.off i{background:var(--ink3)}
.gc-x{margin-left:auto;border:0;background:none;color:var(--ink2);font-size:22px;line-height:1;cursor:pointer;padding:2px 6px}
.gc-list{flex:1;overflow-y:auto;padding:8px 12px 4px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.gc-m{padding:5px 0}
.gc-m .gc-top{display:flex;align-items:center;gap:6px;font-size:11.5px}
.gc-m .gc-nk{font-weight:900}
.gc-m .gc-t{color:var(--ink3);font-size:10.5px}
.gc-m .gc-tx{font-size:14px;line-height:1.5;white-space:pre-wrap;word-break:break-word;margin-top:1px}
.gc-m.me .gc-tx{background:var(--soft);border-radius:8px;padding:4px 8px;display:inline-block;max-width:100%}
.gc-m .gc-adm{margin-left:auto;display:flex;gap:4px}
.gc-m .gc-adm button{font:inherit;font-size:10.5px;border:1px solid var(--rule);background:var(--bg);color:var(--ink2);border-radius:6px;padding:1px 6px;cursor:pointer}
.gc-sys{font-size:12px;color:var(--ink3);text-align:center;padding:6px 0}
.gc-new{position:absolute;left:50%;transform:translateX(-50%);bottom:118px;font:inherit;font-size:12px;font-weight:700;border:0;border-radius:999px;background:var(--ink);color:var(--bg);padding:5px 12px;cursor:pointer;display:none}
.gc-ft{border-top:1px solid var(--rule);padding:8px 10px 10px}
.gc-tags{display:flex;gap:5px;margin-bottom:7px;align-items:center;font-size:11.5px;color:var(--ink3)}
.gc-tags button{font:inherit;font-size:12px;font-weight:700;border:1px solid var(--rule);background:var(--bg);color:var(--ink3);border-radius:999px;padding:2px 9px;cursor:pointer}
.gc-tags button.on{color:#fff;border-color:transparent}
.gc-row{display:flex;gap:6px;align-items:flex-end}
.gc-in{flex:1;resize:none;font:inherit;font-size:16px;line-height:1.4;max-height:96px;min-height:40px;border:1px solid var(--rule);border-radius:10px;padding:8px 10px;background:var(--soft);color:var(--ink);outline:none}
.gc-in:focus{border-color:var(--ink3)}
.gc-send{height:40px;border:0;border-radius:10px;background:var(--ap);color:#fff;font:inherit;font-size:14px;font-weight:900;padding:0 14px;cursor:pointer}
.gc-send:disabled{opacity:.45}
.gc-err{font-size:12px;color:var(--ppp);min-height:0;margin-top:5px;display:none}
.gc-note{font-size:11px;color:var(--ink3);margin-top:5px}`;
    document.head.appendChild(st);

    const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z"/></svg>';
    const fab = document.createElement("button");
    fab.className = "gc-fab"; fab.setAttribute("aria-label", "실시간 채팅 열기");
    fab.innerHTML = `${ICON}<span>실시간 토론</span><span class="gc-n">-</span><span class="gc-un"></span>`;
    const tease = document.createElement("div"); tease.className = "gc-tease";
    const panel = document.createElement("div"); panel.className = "gc-panel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "실시간 익명 토론");
    panel.innerHTML = `<div class="gc-hd"><h4>실시간 익명 토론</h4><span class="gc-on off"><i></i><span>연결 중</span></span><button class="gc-x" aria-label="닫기">×</button></div>
<div class="gc-list" aria-live="polite"></div><button class="gc-new">새 메시지 ↓</button>
<div class="gc-ft"><div class="gc-tags">내 성향</div><div class="gc-row"><textarea class="gc-in" rows="1" placeholder="익명으로 한마디 (Enter 전송)"></textarea><button class="gc-send">보내기</button></div><div class="gc-err"></div><div class="gc-note">가입 없이 익명으로 참여합니다. 같은 내용을 반복해서 올릴 수 없어요.</div></div>`;
    document.body.append(tease, fab, panel);

    const $ = s => panel.querySelector(s);
    const list = $(".gc-list"), inp = $(".gc-in"), send = $(".gc-send"), err = $(".gc-err"), onl = $(".gc-on"), newBtn = $(".gc-new"), tagsEl = $(".gc-tags");
    const fabN = fab.querySelector(".gc-n"), fabUn = fab.querySelector(".gc-un");

    const paintTags = () => {
      tagsEl.querySelectorAll("button").forEach(b => { const on = b.dataset.t === tag; b.classList.toggle("on", on); b.style.background = on ? tcol(b.dataset.t) : ""; });
    };
    TAGS.forEach(([t]) => { const b = document.createElement("button"); b.dataset.t = t; b.textContent = t; b.onclick = () => { tag = t; LS.set("ggyul_chat_tag", t); paintTags(); }; tagsEl.appendChild(b); });
    paintTags();

    let ws, myNum = null, admin = false, open = false, unread = 0, retry = 0, timer, ping, lastErr, teaseT;
    const nearBottom = () => list.scrollHeight - list.scrollTop - list.clientHeight < 60;
    const toBottom = () => { list.scrollTop = list.scrollHeight; newBtn.style.display = "none"; };
    const setOnline = n => { fabN.textContent = n + "명"; onl.querySelector("span").textContent = n + "명 접속 중"; };
    const showErr = m => { err.textContent = m; err.style.display = "block"; clearTimeout(lastErr); lastErr = setTimeout(() => err.style.display = "none", 3500); };

    function row(m) {
      const d = document.createElement("div");
      d.className = "gc-m" + (myNum && m.nick.endsWith("#" + myNum) ? " me" : "");
      d.dataset.id = m.id;
      d.innerHTML = `<div class="gc-top"><span class="gc-nk" style="color:${tcol(m.tag)}">${esc(m.nick)}</span><span class="gc-t">${hhmm(m.t)}</span>${admin ? `<span class="gc-adm"><button data-a="hide">숨김</button><button data-a="ban">24시간 차단</button></span>` : ""}</div><div class="gc-tx">${esc(m.text)}</div>`;
      return d;
    }
    function add(m, initial) {
      const stick = initial || nearBottom();
      list.appendChild(row(m));
      while (list.children.length > 300) list.firstChild.remove();
      if (stick) toBottom(); else newBtn.style.display = "block";
      if (!initial && !open) {
        unread++; fabUn.textContent = unread > 99 ? "99+" : unread; fabUn.style.display = "flex";
        tease.innerHTML = `<b style="color:${tcol(m.tag)}">${esc(m.nick)}</b><span>${esc(m.text)}</span>`;
        tease.classList.add("on"); clearTimeout(teaseT); teaseT = setTimeout(() => tease.classList.remove("on"), 5000);
      }
    }

    function connect() {
      clearTimeout(timer);
      try { ws = new WebSocket(WS + "?u=" + encodeURIComponent(uid) + (adminKey ? "&k=" + encodeURIComponent(adminKey) : "")); } catch (e) { return schedule(); }
      ws.onopen = () => { retry = 0; onl.classList.remove("off"); clearInterval(ping); ping = setInterval(() => { if (ws.readyState === 1 && !document.hidden) ws.send('{"type":"ping"}'); }, 50000); };
      ws.onmessage = e => {
        let d; try { d = JSON.parse(e.data); } catch (x) { return; }
        if (d.type === "hello") {
          myNum = d.num; admin = d.admin; list.innerHTML = "";
          if (!d.history.length) list.innerHTML = '<div class="gc-sys">아직 대화가 없어요. 첫 마디를 남겨 보세요.</div>';
          d.history.forEach(m => add(m, true)); setOnline(d.online);
        } else if (d.type === "msg") { const s = list.querySelector(".gc-sys"); if (s) s.remove(); add(d.m, false); }
        else if (d.type === "online" || d.type === "pong") setOnline(d.n ?? d.online);
        else if (d.type === "hide") d.ids.forEach(id => { const el = list.querySelector(`[data-id="${id}"]`); if (el) el.remove(); });
        else if (d.type === "err") showErr(d.msg);
      };
      ws.onclose = () => { onl.classList.add("off"); onl.querySelector("span").textContent = "다시 연결 중"; clearInterval(ping); schedule(); };
      ws.onerror = () => { try { ws.close(); } catch (e) {} };
    }
    function schedule() { if (document.hidden) return; clearTimeout(timer); timer = setTimeout(connect, Math.min(30000, 1000 * 2 ** retry++)); }

    // 탭을 오래 숨겨두면 연결을 끊고, 다시 보면 재연결
    let hideT;
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) { hideT = setTimeout(() => { if (ws) { ws.onclose = null; ws.close(); } }, 120000); }
      else { clearTimeout(hideT); if (!ws || ws.readyState > 1) { retry = 0; connect(); } }
    });

    function submit() {
      const t = inp.value.trim(); if (!t) return;
      if (!ws || ws.readyState !== 1) return showErr("연결 중이에요. 잠시 후 다시 보내 주세요.");
      ws.send(JSON.stringify({ type: "msg", text: t, tag }));
      inp.value = ""; grow(); inp.focus();
    }
    const grow = () => { inp.style.height = "auto"; inp.style.height = Math.min(96, inp.scrollHeight) + "px"; };
    inp.addEventListener("input", grow);
    inp.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); submit(); } });
    send.onclick = submit;
    newBtn.onclick = toBottom;
    list.addEventListener("scroll", () => { if (nearBottom()) newBtn.style.display = "none"; });
    list.addEventListener("click", e => {
      const b = e.target.closest(".gc-adm button"); if (!b || !admin) return;
      const id = +b.closest(".gc-m").dataset.id;
      if (b.dataset.a === "ban" && !confirm("이 사람의 글을 모두 숨기고 24시간 작성을 막을까요?")) return;
      ws.send(JSON.stringify({ type: "admin", act: b.dataset.a, id, hours: 24 }));
    });
    const openP = () => { open = true; panel.classList.add("on"); fab.style.display = "none"; tease.classList.remove("on"); unread = 0; fabUn.style.display = "none"; toBottom(); if (matchMedia("(min-width:561px)").matches) inp.focus(); };
    const closeP = () => { open = false; panel.classList.remove("on"); fab.style.display = ""; };
    fab.onclick = openP; tease.onclick = openP; $(".gc-x").onclick = closeP;
    document.addEventListener("keydown", e => { if (e.key === "Escape" && open) closeP(); });

    connect();
  }
})();
