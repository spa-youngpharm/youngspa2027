{
  const C = window.CONTENT;
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };

  // 날짜: 한국 시간 기준
  const DAY = 86400000;
  let dateText = "날짜 추후 안내", over = false, dday = "";
  if (C.date) {
    const [y, m, d] = C.date.split("-").map(Number);
    const event = Date.UTC(y, m - 1, d);
    dateText = `${y}. ${m}. ${d}. (${"일월화수목금토"[new Date(event).getUTCDay()]})`;
    over = Date.now() > new Date(`${C.date}T${C.end}:00+09:00`).getTime();
    const today = Math.floor((Date.now() + 9 * 3600000) / DAY) * DAY;
    const left = Math.round((event - today) / DAY);
    dday = over ? "종료" : left ? `D-${left}` : "D-DAY";
    $("dday").textContent = dday;
    $("dday").hidden = false;
  }

  // 링크: 비어 있으면 숨기고, 행사가 끝나면 신청 버튼도 숨김
  document.querySelectorAll("[data-link]").forEach(a => {
    const url = C[a.dataset.link];
    if (a.dataset.link === "chatUrl" && !(url && C.date && Date.now() >= new Date(`${C.date}T00:00:00+09:00`).getTime())) {
      a.href = "#join";
      a.setAttribute("role", "button");
      a.setAttribute("aria-haspopup", "dialog");
      a.onclick = e => { e.preventDefault(); $("soon").showModal(); };
      a.onkeydown = e => { if (e.key === " ") { e.preventDefault(); a.click(); } };
      return;
    }
    if (!url || (a.dataset.link === "applyUrl" && over)) { a.hidden = true; return; }
    a.href = url;
    if (/^https?:/.test(url)) { a.target = "_blank"; a.rel = "noopener"; }
    // 마감 뒤에도 버튼은 신청 페이지로 연결하고, 마감 안내는 신청 페이지에서 보여줌
    if (a.dataset.link === "applyUrl" && (C.applyClosed || (C.applyUntil && Date.now() > new Date(`${C.applyUntil}T23:59:59+09:00`).getTime()))) a.textContent = a.classList.contains("small") ? "참가 신청" : "신청하러 가기";
    else if (a.dataset.link === "applyUrl" && C.waitlist) { a.textContent = a.classList.contains("small") ? "예비자 신청" : "예비자 신청하기"; $("wait").hidden = false; }
  });

  $("soonclose").onclick = () => $("soon").close();
  $("soon").addEventListener("click", e => { if (e.target === $("soon")) $("soon").close(); });

  // 약봉투
  {
  const fact = (name, main, extra) => {
    if (!main) return;
    const dd = el("dd");
    dd.append(el("b", "", main));
    if (extra) dd.append(el("br"), extra);
    $("facts").append(el("dt", "", name), dd);
  };
  fact("일시", dateText, `${C.start} ~ ${C.end} (접수 ${C.doors}부터)`);
  if (C.date) $("facts").lastChild.querySelector("b").after(" ", el("small", "left", dday));
  fact("장소", C.place);
  fact("대상", C.target);
  const full = C.applyClosed || (C.applyUntil && Date.now() > new Date(`${C.applyUntil}T23:59:59+09:00`).getTime());
  fact("모집", full ? "신청 마감" : C.waitlist ? "선착순 마감, 예비자 접수 중" : C.capacity && `${C.applyFrom ? `${C.applyFrom}~ ` : ""}선착순 ${C.capacity}명`);
  if (full) {
    // 마감되면 모집 기간과 인원에 취소선을 긋고 옆에 신청 마감 도장을 찍음
    const dd = $("facts").lastChild, stamp = document.createElement("span");
    stamp.className = "stamp";
    stamp.textContent = "신청 마감";
    dd.textContent = "";
    if (C.applyFrom) {
      const from = document.createElement("s");
      from.textContent = `${C.applyFrom}~`;
      dd.append(from, " ");
    }
    const end = document.createElement("span");
    end.className = "end";
    dd.append(end);
    dd.className = "full";
    if (C.capacity) {
      const s = document.createElement("s");
      s.textContent = `선착순 ${C.capacity}명`;
      end.append(s, " ");
    }
    end.append(stamp);
    // 첫 화면 제목의 2027 옆 큰 도장. 2027이 밀리지 않게 index.html에 처음부터 안 보이게 자리를 잡아 둠
    // 움직임은 motion.js에서 시작. 혹시 motion.js가 막혀도 5초 뒤에는 도장이 보임
    const big = document.querySelector("#top .stamp.big");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) big.classList.remove("wait-view");
    else setTimeout(() => { if (!window.stampReady) big.classList.add("on"); }, 5000);
  } else document.querySelector("#top .stamp.big").remove();
  fact("비용", C.fee && `참가비 ${C.fee}`);
  if (C.fee) $("facts").lastChild.className = "free";
  fact("제공", C.gift);
  $("tel").textContent = C.tel;
  $("tel").href = "tel:" + C.tel.replace(/\D/g, "");
  }

  // 프로그램
  $("when").textContent = `${dateText} ${C.start} ~ ${C.end}`;
  if (C.host) {
    const [name, ...role] = C.host.split(" ");
    $("host").append(el("b", "", `사회: ${name}`), ` ${role.join(" ")}`);
  }
  // "16:40 ~ 17:10"을 시작과 끝으로 나눔 (모바일에서 두 줄로 표시)
  const timeEl = t => {
    const [from, to] = t.split(" ~ "), e = el("span", "time", from);
    e.append(el("i", "", ` ~ ${to}`));
    return e;
  };
  C.program.forEach(p => {
    const li = el("li", p.part ? "part" : p.rest ? "rest" : p.talk ? "talk" : "");
    li.append(timeEl(p.time));
    if (p.part) { li.append(el("span", "", p.part)); $("list").append(li); return; }
    const body = el("div");
    const h = el("h3", "", p.title);
    if (p.aside) h.append(" ", el("small", "", `(${p.aside})`));
    if (p.again) h.append(" ", el("span", "again", p.again));
    body.append(h);
    if (p.desc) body.append(el("p", "desc", p.desc));
    if (p.bio) {
      const more = el("div", "more"), b = el("button", "", "연자 약력");
      b.type = "button";
      b.onclick = () => { $("bioname").textContent = p.speaker; $("biotext").textContent = p.bio; $("bio").showModal(); };
      more.append(b);
      body.append(more);
    }
    li.append(body);
    if (!p.speaker) li.classList.add("solo");
    if (p.speaker) {
      const who = el("div", "who");
      if (p.people) p.people.forEach(([name, role]) => {
        const line = el("p", "one");
        line.append(el("b", "", name), el("span", "", role));
        who.append(line);
      });
      else {
        who.append(el("b", "", p.speaker));
        if (p.role) who.append(el("span", "", p.role));
      }
      li.append(who);
    }
    $("list").append(li);
  });

  // 면허증 신청 안내: 모바일에서는 버튼을 누르면 같은 내용을 팝업으로 옮겨 보여줌
  const lic = $("lic"), licbox = $("licbox"), licopen = $("licopen");
  licopen.onclick = () => { $("licslot").append(licbox); lic.showModal(); lic.scrollTop = 0; };
  $("licclose").onclick = () => lic.close();
  lic.addEventListener("click", e => { if (e.target === lic) lic.close(); });
  lic.addEventListener("close", () => licopen.after(licbox));

  // 강의자료 (당일용 페이지 day.html에만 있음): 행사 당일 정해진 시간에만 받기 버튼을 보여줌
  if ($("mlist")) {
  const M = C.materials, at = t => new Date(`${C.date}T${t}:00+09:00`).getTime();
  const phase = !C.date || Date.now() < at(M.from) ? "before" : Date.now() > at(M.to) + 59999 ? "after" : "open";
  $("mwhen").textContent = C.date ? `${dateText} ${M.from}부터 ${M.to}까지` : "";
  let password = "", target = null;
  if (C.date) $("opensname").firstChild.textContent = `강의자료는 ${C.date.split("-").slice(1).map(Number).join("/")}에`;
  $("opensclose").onclick = () => $("opens").close();
  $("opens").addEventListener("click", e => { if (e.target === $("opens")) $("opens").close(); });
  const card = (title, files, state, all) => {
    const li = el("li", all ? "all" : ""), info = el("div");
    info.append(el("h3", "", title));
    li.append(info);
    if (files.length && phase === "open") {
      const b = el("button", "btn small", all ? "전체 받기" : "자료 받기");
      b.type = "button";
      b.setAttribute("aria-label", all ? `강의자료 ${files.length}개 한 번에 받기` : `${title} 자료 받기`);
      b.onclick = () => {
        target = { files, all };
        $("lockname").textContent = all ? `강의자료 ${files.length}개 한 번에 받기` : title;
        $("lockmsg").textContent = "";
        $("pw").value = password;
        $("lock").showModal();
      };
      li.append(b);
    } else if (phase === "before" && !state) {
      const b = el("button", "state", "당일 공개");
      b.type = "button";
      b.setAttribute("aria-haspopup", "dialog");
      b.setAttribute("aria-label", `${title}, 당일 공개. 공개 일정 보기`);
      // 페이지를 열어 둔 사이 공개 시간이 됐으면 새로 고쳐 받기 버튼을 보여줌
      b.onclick = () => C.date && Date.now() >= at(M.from) ? location.reload() : $("opens").showModal();
      li.append(b);
    } else li.append(el("span", "state", state || { before: "당일 공개", open: "준비 중", after: "다운로드 종료" }[phase]));
    $("mlist").append(li);
  };
  const talks = C.program.filter(p => p.talk), ready = p => !p.note && p.file;
  talks.forEach(p => card(p.title, ready(p) ? [p.file] : [], p.note));
  // 여러 파일을 따로 내려받으면 휴대폰에서 막히므로, 모두 연 뒤 압축파일 하나로 묶어서 줌
  card("한 번에 받기", talks.filter(ready).map(p => p.file), "", true);
  $("lockclose").onclick = () => $("lock").close();
  $("lockform").onsubmit = async e => {
    e.preventDefault();
    const pw = $("pw").value.trim(), { files, all } = target;
    $("lockgo").disabled = true;
    $("lockmsg").textContent = "파일을 여는 중입니다.";
    try {
      const opened = [];
      for (const f of files) {
        if (all) $("lockmsg").textContent = `파일을 여는 중입니다. (${opened.length + 1}/${files.length})`;
        const res = await fetch(f);
        if (!res.ok) throw new Error("load");
        opened.push(await Lock.open(await res.arrayBuffer(), pw));
      }
      const { name, data } = all ? { name: "2027 새내기약사 세미나 강의자료.zip", data: Lock.zip(opened) } : opened[0];
      password = pw;
      const a = el("a");
      a.href = URL.createObjectURL(new Blob([data], { type: "application/octet-stream" }));
      a.download = name;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      $("lockmsg").textContent = "";
      $("lock").close();
    } catch (err) {
      $("lockmsg").textContent = err.name === "OperationError" ? "암호가 맞지 않습니다. 다시 확인해 주세요." : "파일을 받지 못했습니다. 잠시 후 다시 시도해 주세요.";
    }
    $("lockgo").disabled = false;
  };
  }

  // 작년 후기
  const R = $("reviews");
  C.reviews.forEach(r => {
    const li = el("li"), t = el("div");
    r.text.split("|").forEach((s, i) => { if (i) t.append(" ", el("br")); t.append(s); });
    li.append(t);
    if (r.who) li.append(el("span", "", r.who));
    R.querySelector(".quotes").append(li);
  });
  C.photos.forEach(f => {
    const img = el("img");
    img.src = f.src; img.alt = f.alt || ""; img.loading = "lazy";
    R.querySelector(".photos").append(img);
  });
  if (C.reviews.length || C.photos.length) {
    R.hidden = false;
    document.querySelector('.nav a[href="#reviews"]').hidden = false;
  }

  // 지난 세미나
  if (C.past && C.past.items.length) {
    $("past").querySelector("summary").textContent = C.past.title;
    $("past").open = true;
    C.past.items.forEach(([title, who, best]) => {
      const li = el("li", best ? "best" : "");
      if (best) {
        // 색연필로 그린 별. 화면낭독기에서는 "1위"로 읽음
        const star = el("img", "star");
        star.src = "img/star.svg"; star.alt = best;
        li.append(star);
      }
      li.append(el("b", "", title));
      li.append(el("span", "", who));
      $("past").querySelector("ul").append(li);
    });
  } else $("past").hidden = true;

  // 후원사
  (C.sponsors || []).forEach(s => {
    const li = el("li"), box = el(s.url ? "a" : "span");
    if (s.url) { box.href = s.url; box.target = "_blank"; box.rel = "noopener"; }
    if (s.logo) {
      const img = el("img");
      img.src = s.logo; img.alt = s.name;
      img.onerror = () => { box.textContent = s.name; };
      box.append(img);
    } else box.textContent = s.name;
    li.append(box);
    $("sponsors").querySelector("ul").append(li);
    $("sponsors").hidden = false;
  });

  // 오시는 길
  $("pname").textContent = C.place;
  $("paddr").textContent = C.address;
  const q = encodeURIComponent(C.address);
  $("naver").href = C.naver ? `https://map.naver.com/p/entry/place/${C.naver.id}` : `https://map.naver.com/p/search/${q}`;
  // 휴대폰: 네이버 지도 앱이 장소 없이 열리기만 하는 주소가 있어, 장소 번호와 위치를 함께 넘기는 앱 연결 주소를 씀.
  // 아이폰은 app.map.naver.com/launchApp 주소가 "열기"를 묻지 않고 앱을 엶 (앱이 없으면 네이버 안내 페이지)
  // 인스타그램, 카카오톡 같은 앱 안에서는 지도 앱이 열리지 않으므로 휴대폰용 웹 장소 페이지를 씀
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua), N = C.naver;
  if (N && (ios || /Android/.test(ua))) {
    const web = `https://m.place.naver.com/place/${N.id}/location`, a = $("naver");
    const spot = `place?lat=${N.lat}&lng=${N.lng}&name=${encodeURIComponent(N.name)}&appname=${encodeURIComponent(location.origin)}`;
    if (/Instagram|FBAN|FBAV|KAKAOTALK|NAVER|; wv\)/i.test(ua)) a.href = web;
    else {
      a.href = ios ? `https://app.map.naver.com/launchApp/${spot}&pinId=${N.id}&id=${N.id}`
        : `intent://${spot}#Intent;scheme=nmap;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;package=com.nhn.android.nmap;S.browser_fallback_url=${encodeURIComponent(web)};end`;
      a.removeAttribute("target"); // 새 창으로 열면 앱이 열린 뒤 빈 창이 남음
    }
  }
  $("kakao").href = C.kakaoUrl || `https://map.kakao.com/?q=${q}`;
  $("google").href = C.googleUrl || `https://www.google.com/maps/search/?api=1&query=${q}`;
}
