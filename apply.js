{
  const C = window.CONTENT;
  const $ = id => document.getElementById(id);

  // 구글폼 항목 번호. 구글폼에서 질문을 지우고 새로 만들거나 선택지를 바꾸면 여기도 맞춰야 합니다.
  const ENTRY = { agree: "1884265043", name: "1212348438", phone: "1777370932", email: "543794376", who: "1238736983" };
  // label은 구글폼 선택지와 글자까지 똑같아야 접수됨.
  const WHO = {
    student: { label: "약학대학생 (27년도 졸업예정자)", answer: () => pick("school"), entry: "2128253407", page: 1, title: "출신학교" },
    worker: { label: "근무약사(1~3년차)", answer: () => `${pick("year")} / ${val("pharmacy")}`, entry: "1063433547", page: 2, title: "근무 정보" },
    etc: { label: "기타", answer: () => pick("kind") === "재학생" ? `재학생 / ${pick("school2")} / ${pick("grade")}` : pick("kind") === "근무약사" ? `근무약사 / ${pick("years")}` : val("reason"), entry: "1934653135", page: 3, title: "기타" }
  };
  const SCHOOLS = ["가천대", "가톨릭대", "강원대", "경북대", "경상국립대", "경성대", "경희대", "계명대", "고려대", "단국대", "대구가톨릭대", "덕성여대", "동국대", "동덕여대", "목포대", "부산대", "삼육대", "서울대", "성균관대", "숙명여대", "순천대", "아주대", "연세대", "영남대", "우석대", "원광대", "이화여대", "인제대", "전남대", "전북대", "제주대", "조선대", "중앙대", "차의과대", "충남대", "충북대", "한양대", "기타(외국약대)"];

  // 졸업예정자가 학교를 고르면 화면에 보여주는 문구. 구글폼에는 학교 이름만 보냄
  const senior = s => s.startsWith("기타") ? `${s} 예비약사` : `${s} 6학년 예비약사`;

  // 학교 선택창: 버튼을 누르면 학교 목록이 펼쳐짐
  ["school", "school2"].forEach(id => {
    const box = $(id).querySelector(".picker"), open = document.createElement("button"), list = document.createElement("div");
    open.type = "button";
    open.className = "pickbtn";
    open.textContent = "학교를 선택해 주세요";
    open.setAttribute("aria-expanded", "false");
    open.setAttribute("aria-controls", id + "-list");
    list.id = id + "-list";
    list.className = "chips schools";
    list.hidden = true;
    SCHOOLS.forEach(s => {
      const label = document.createElement("label"), input = document.createElement("input"), text = document.createElement("span");
      input.type = "radio"; input.name = id; input.value = s;
      text.textContent = s;
      label.append(input, text);
      list.append(label);
    });
    const toggle = on => { list.hidden = !on; open.setAttribute("aria-expanded", String(on)); };
    open.addEventListener("click", () => {
      toggle(list.hidden);
      if (!list.hidden) (list.querySelector(":checked") || list.querySelector("input")).focus({ preventScroll: true });
    });
    list.addEventListener("change", e => { open.textContent = id === "school" ? senior(e.target.value) : e.target.value; open.classList.add("on"); });
    // 마우스나 손가락으로 고르면 닫고, 방향키로 옮길 때는 열어 둠
    let pressed = false;
    list.addEventListener("pointerdown", () => { pressed = true; });
    list.addEventListener("click", e => { if (e.target.matches("input") && pressed) { pressed = false; toggle(false); open.focus({ preventScroll: true }); } });
    list.addEventListener("keydown", e => {
      pressed = false;
      if (e.key === "Enter" || e.key === "Escape") { e.preventDefault(); toggle(false); open.focus(); }
    });
    document.addEventListener("pointerdown", e => { if (!box.contains(e.target)) toggle(false); });
    box.append(open, list);
  });

  const day = s => {
    const [y, m, d] = s.split("-").map(Number);
    return `${y}. ${m}. ${d}. (${"일월화수목금토"[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]})`;
  };
  const row = (dl, k, v) => {
    if (!v) return;
    const dt = document.createElement("dt"), dd = document.createElement("dd");
    dt.textContent = k; dd.textContent = v;
    dl.append(dt, dd);
  };
  row($("facts"), "일시", C.date ? `${day(C.date)} ${C.start} ~ ${C.end}` : "날짜 추후 안내");
  if (C.date) {
    // 행사까지 남은 날짜 (한국 시간 기준)
    const left = Math.round((Date.parse(C.date) - Math.floor((Date.now() + 9 * 3600000) / 86400000) * 86400000) / 86400000);
    const d = document.createElement("small");
    d.className = "left";
    d.textContent = left < 0 ? "종료" : left ? `D-${left}` : "D-DAY";
    $("facts").lastChild.append(" ", d);
  }
  row($("facts"), "장소", C.place);
  const full = C.applyClosed || (C.applyUntil && Date.now() > new Date(`${C.applyUntil}T23:59:59+09:00`).getTime());
  row($("facts"), "모집", full ? "신청 마감" : C.waitlist ? "선착순 마감, 예비자 접수 중" : C.capacity && `${C.applyFrom ? `${C.applyFrom}~ ` : ""}선착순 ${C.capacity}명`);
  if (full) {
    // 마감되면 "선착순 150명"에 취소선을 긋고 옆에 신청 마감 도장을 찍음
    const dd = $("facts").lastChild, stamp = document.createElement("span");
    stamp.className = "stamp";
    stamp.textContent = "신청 마감";
    dd.textContent = "";
    if (C.applyFrom) {
      const from = document.createElement("b");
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
  }
  row($("facts"), "비용", C.fee && `참가비 ${C.fee}`);
  if (C.fee) $("facts").lastChild.className = "free";

  const limit = C.applyUntil ? `${C.applyUntil}T23:59:59+09:00` : C.date && `${C.date}T${C.end}:00+09:00`;
  const closed = () => C.applyClosed || (limit && Date.now() > new Date(limit).getTime());
  // 마감되면 신청서는 그대로 보여주되 모든 칸을 회색으로 잠금
  let locked = false;
  const showClosed = () => {
    locked = true;
    $("form").classList.add("locked");
    $("form").querySelectorAll("input, button").forEach(e => { e.disabled = true; });
    $("send").textContent = "신청 마감";
    $("left").textContent = "";
    $("wait").hidden = true;
    $("lead").hidden = true;
    $("closed").hidden = false;
  };

  // 페이지를 열어 둔 사이 마감됐는지 서버의 최신 content.js에서 다시 확인. 확인하지 못하면 신청을 막지 않음
  const closedNow = async () => {
    try {
      const r = await fetch(`content.js?t=${Date.now()}`, { cache: "no-store", signal: AbortSignal.timeout(4000) });
      return r.ok && /^\s*applyClosed:\s*true/m.test(await r.text());
    } catch { return false; }
  };

  // 예비자 접수: 안내를 보여주고, 안내를 본 사람의 신청에는 성함 앞에 [예비]를 붙여 구글폼에서 구분되게 함
  const SEND = C.waitlist ? "예비자로 신청하기" : "신청하기";
  $("send").textContent = SEND;
  if (C.waitlist) {
    $("wait").hidden = false;
    $("done").querySelector("h2").textContent = "예비자로 신청서를 보냈습니다!";
    $("donetext").textContent = "신청해 주셔서 감사합니다. 선착순 모집이 마감되어 예비자 명단에 접수될 예정입니다. 취소자가 생기면 입력해 주신 연락처로 순번대로 연락드리겠습니다.";
  }

  const pick = n => document.querySelector(`[name="${n}"]:checked`)?.value || "";
  const who = () => pick("who");
  const kind = () => who() === "etc" ? pick("kind") : "";
  const val = id => $(id).value.trim();
  // 010-0000-0000, 010 0000 0000, +82 10-0000-0000 모두 01000000000으로 바꿈
  const phone = () => val("phone").replace(/[^\d+]/g, "").replace(/^\+?820?(?=1)/, "0");
  const reveal = () => {
    document.querySelectorAll("[data-for]").forEach(d => { d.hidden = d.dataset.for !== who(); });
    document.querySelectorAll("[data-kind]").forEach(d => { d.hidden = d.dataset.kind !== kind(); });
  };

  function mark(id, msg) {
    $(id + "-e").textContent = msg;
    if (id !== "send") $(id).toggleAttribute("data-bad", !!msg);
    if ($(id).matches("input")) $(id).setAttribute("aria-invalid", String(!!msg));
    return !msg;
  }
  const RULES = {
    name: () => val("name") ? "" : "성함을 입력해 주세요.",
    phone: () => /^(010\d{8}|01[16789]\d{7,8})$/.test(phone()) ? "" : "휴대폰 번호를 확인해 주세요. 예) 01012345678",
    email: () => /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(val("email")) ? "" : "이메일 주소를 확인해 주세요. 예) abcdef@naver.com",
    who: () => who() ? "" : "하나를 선택해 주세요.",
    school: () => who() !== "student" || pick("school") ? "" : "학교를 선택해 주세요.",
    year: () => who() !== "worker" || pick("year") ? "" : "연차를 선택해 주세요.",
    pharmacy: () => who() !== "worker" || val("pharmacy") ? "" : "약국명과 지역을 입력해 주세요.",
    kind: () => who() !== "etc" || pick("kind") ? "" : "하나를 선택해 주세요.",
    school2: () => kind() !== "재학생" || pick("school2") ? "" : "학교를 선택해 주세요.",
    grade: () => kind() !== "재학생" || pick("grade") ? "" : "학년을 선택해 주세요.",
    years: () => kind() !== "근무약사" || pick("years") ? "" : "연차를 선택해 주세요.",
    reason: () => kind() !== "직접입력" || val("reason") ? "" : "내용을 입력해 주세요.",
    agree: () => $("agree").checked ? "" : "동의해 주셔야 신청할 수 있습니다."
  };
  $("phone").addEventListener("change", () => { $("phone").value = phone(); });
  Object.keys(RULES).forEach(id => $(id).addEventListener("change", () => { reveal(); mark(id, RULES[id]()); }));
  reveal();

  let sending = false;
  // 모든 항목이 채워져야 신청하기 버튼이 켜짐. 꺼진 상태에서 누르면 비어 있는 첫 칸으로 이동하고 빈칸을 연한 빨강으로 표시
  const NAMES = { name: "성함", phone: "연락처", email: "이메일", who: "해당되는 내용", school: "출신학교", year: "연차", pharmacy: "약국명과 지역", kind: "기타 선택", school2: "학교", grade: "학년", years: "연차", reason: "직접입력", agree: "개인정보 동의" };
  const ready = () => {
    if (sending || locked) return;
    const left = Object.keys(RULES).filter(id => RULES[id]()).map(id => NAMES[id]);
    const text = left.length ? `남은 항목: ${left.join(", ")}` : "";
    $("send").classList.toggle("off", !!left.length);
    if ($("left").textContent !== text) $("left").textContent = text;
  };
  $("form").addEventListener("input", e => {
    // 빨갛게 표시된 칸은 올바르게 채우는 즉시 표시를 지움
    if (RULES[e.target.id] && e.target.hasAttribute("data-bad") && !RULES[e.target.id]()) mark(e.target.id, "");
    ready();
  });
  $("form").addEventListener("change", ready);
  addEventListener("pageshow", () => { reveal(); ready(); });
  ready();
  if (closed()) showClosed();
  $("form").addEventListener("submit", async e => {
    e.preventDefault();
    if (sending || locked) return;
    if (closed()) { showClosed(); return; }
    const bad = Object.keys(RULES).filter(id => !mark(id, RULES[id]()));
    if (bad.length) {
      const first = $(bad[0]);
      (first.matches("fieldset") ? first.querySelector("button, input") : first).focus({ preventScroll: true });
      (first.closest(".field") || first).scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      return;
    }
    if (!C.formReady) {
      // 구글폼이 받지 못하는 상태에서 "보냈어요"가 나오지 않도록 막음
      mark("send", "신청 페이지를 준비하고 있습니다. 아직 신청이 접수되지 않았습니다.");
      return;
    }
    const w = WHO[who()];
    const body = new URLSearchParams({
      [`entry.${ENTRY.agree}`]: "예",
      [`entry.${ENTRY.name}`]: (C.waitlist ? "[예비] " : "") + val("name"),
      [`entry.${ENTRY.phone}`]: phone(),
      [`entry.${ENTRY.email}`]: val("email"),
      [`entry.${ENTRY.who}`]: w.label,
      [`entry.${w.entry}`]: w.answer(),
      fvv: "1",
      pageHistory: `0,${w.page},4`
    });
    sending = true;
    $("send").disabled = true;
    $("send").textContent = "보내는 중";
    mark("send", "");
    if (await closedNow()) {
      showClosed();
      $("closed").scrollIntoView({ block: "center" });
      return;
    }
    try {
      // 구글폼은 다른 사이트에 결과를 알려주지 않으므로, 여기서는 전송 실패(인터넷 끊김)만 알 수 있습니다.
      await fetch(`https://docs.google.com/forms/d/e/${C.formId}/formResponse`, { method: "POST", mode: "no-cors", body });
      row($("sum"), "성함", val("name"));
      row($("sum"), "연락처", phone());
      row($("sum"), "이메일", val("email"));
      row($("sum"), w.title, who() === "student" ? senior(w.answer()) : w.answer());
      $("form").hidden = true;
      $("done").hidden = false;
      $("done").focus({ preventScroll: true });
      $("done").scrollIntoView({ block: "center" });
    } catch {
      mark("send", "보내지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.");
      sending = false;
      $("send").disabled = false;
      $("send").textContent = SEND;
    }
  });
}
