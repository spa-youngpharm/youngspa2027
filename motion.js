/* 화면에 보이는 순간 한 번 움직이는 효과: D-day와 작년 1위 강의에 형광펜 긋기, 모집 줄의 신청 마감 도장 찍기,
   프로그램 1부와 2부 펼치기, 지도 버튼 두 번 깜빡이기
   움직임 줄이기를 켠 사용자에게는 움직임 없이 바로 보여줌 */
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const seen = new IntersectionObserver(list => list.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("on");
    seen.unobserve(e.target);
  }), { threshold: 0.4, rootMargin: "0px 0px -30% 0px" });
  document.querySelectorAll("#dday, .left, .full .stamp, .maps, .hl").forEach(n => { n.classList.add("wait-view"); seen.observe(n); });

  // 제목 옆 큰 도장: 도장 글꼴만 준비되면(늦어도 1초) 그림을 기다리지 않고 바로 찍음.
  // 인스타그램이나 카카오톡 안에서 열면 화면이 뜨기 전에 움직임이 끝나 버리므로 그때만 조금 더 기다림
  const big = document.querySelector(".stamp.big");
  if (big) {
    big.classList.add("wait-view");
    window.stampReady = true;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const font = document.fonts?.load('40px JuaTitle', "신청 마감").catch(() => {});
    const pause = /Instagram|FBAN|FBAV|KAKAOTALK/i.test(navigator.userAgent) ? 350 : 60;
    const shown = () => new Promise(r => {
      if (!document.hidden) return r();
      document.addEventListener("visibilitychange", function f() { if (!document.hidden) { document.removeEventListener("visibilitychange", f); r(); } });
    });
    Promise.race([font, wait(1000)]).then(shown)
      // 당일용 페이지에서는 도장이 강의자료 아래에 있으므로, 조금 내렸고 화면에 들어왔을 때 찍음
      .then(() => new Promise(r => {
        if (!document.body.classList.contains("daypage") || scrollY > 40) return r();
        addEventListener("scroll", function f() { if (scrollY > 40) { removeEventListener("scroll", f); r(); } }, { passive: true });
      }))
      .then(() => new Promise(r => new IntersectionObserver((l, o) => { if (l.some(e => e.isIntersecting)) { o.disconnect(); r(); } }, { rootMargin: "0px 0px -15% 0px" }).observe(big)))
      .then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))).then(() => wait(pause))
      .then(() => big.classList.add("on"));
  }

  // 첫 화면 아래 전체: 스크롤하면 내용이 살짝 떠오르며 서서히 나타남. [대상, 여러 개일 때 간격(ms)]
  const rise = [
    ["#program > *:not(.sub), #program > .sub, #reviews > *:not(.score, .quotes), #start > *:not(.steps), .perks > *, .joinhead > *, #sponsors h2"],
    ["#place > div > *"], ["#place .map"], [".guardtext > *"], [".guardart"],
    [".score li", 110], [".quotes li", 110], [".steps li", 110], [".rooms .chat", 110], ["#sponsors li", 110]
  ];
  const show = n => {
    n.classList.add("in");
    n.addEventListener("transitionend", e => { if (e.target === n && e.propertyName === "translate") { n.classList.remove("rv", "in"); n.style.removeProperty("--d"); } });
  };
  const near = new IntersectionObserver(list => list.forEach(e => {
    if (!e.isIntersecting) return;
    near.unobserve(e.target);
    show(e.target);
  }), { threshold: 0.08, rootMargin: "0px 0px -9% 0px" });
  const hidden = [];
  rise.forEach(([sel, gap]) => [...document.querySelectorAll(sel)].forEach((n, i) => {
    if (!n.offsetParent) return; // 휴대폰에서 팝업으로 보여 주는 면허증 안내처럼 화면에 없는 것은 그대로 둠
    n.classList.add("rv");
    if (gap) n.style.setProperty("--d", `${i * gap}ms`);
    hidden.push(n);
    near.observe(n);
  }));
  addEventListener("beforeprint", () => hidden.forEach(n => n.classList.remove("rv")));

  // 프로그램: 1부와 2부를 접어 두었다가 제목 줄이 보이면 펼침. 1부가 다 펼쳐진 뒤에 2부를 살핌
  const folds = [...document.querySelectorAll("#list .part")].map(part => {
    const rows = [];
    for (let n = part.nextElementSibling; n && n.classList.contains("talk"); n = n.nextElementSibling) rows.push(n);
    rows.forEach(n => n.classList.add("shut"));
    return { part, rows };
  });
  const past = document.querySelector("#past"), old = [...document.querySelectorAll("#past li")];
  if (past && old.length) {
    old.forEach(n => n.classList.add("shut"));
    folds.push({ part: past.querySelector("summary"), rows: old });
  }
  const unfold = async (f, quick) => {
    const shut = f.rows.filter(n => n.classList.contains("shut"));
    shut.forEach(n => n.classList.remove("shut"));
    if (quick) return;
    const heights = shut.map(n => n.offsetHeight);
    await Promise.all(shut.map((n, i) => n.animate(
      [{ height: 0, paddingBlock: 0, opacity: 0, overflow: "hidden" }, { height: `${heights[i]}px`, opacity: 1, overflow: "hidden" }],
      { duration: 480, delay: i * 160, easing: "cubic-bezier(.3,.7,.2,1)", fill: "backwards" }).finished)).catch(() => {});
  };
  const view = new IntersectionObserver(async list => {
    const e = list[list.length - 1], above = e.boundingClientRect.top < 0;
    if (!e.isIntersecting && !above) return;
    view.disconnect();
    await unfold(folds.shift(), above);
    if (folds.length) view.observe(folds[0].part);
  }, { threshold: 0.5, rootMargin: "0px 0px -25% 0px" });
  if (folds.length) view.observe(folds[0].part);
  // 메뉴로 건너뛰거나 인쇄할 때는 위치가 어긋나지 않도록 바로 모두 펼침
  const all = () => { view.disconnect(); folds.splice(0).forEach(f => unfold(f, true)); };
  document.addEventListener("click", e => { if (e.target.closest('a[href^="#"]')) all(); }, true);
  addEventListener("beforeprint", all);
  // 새로고침 등으로 이미 지나친 위치에서 시작하면, 보던 곳이 밀리지 않게 바로 펼침
  addEventListener("scroll", () => {
    if (!folds.length || folds[0].part.getBoundingClientRect().bottom >= 0) return;
    const before = document.documentElement.scrollHeight;
    all();
    if (!CSS.supports("overflow-anchor", "auto")) scrollBy({ top: document.documentElement.scrollHeight - before, behavior: "instant" });
  }, { passive: true });
  if (location.hash.length > 1) { all(); document.getElementById(location.hash.slice(1))?.scrollIntoView(); }
}
