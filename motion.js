/* 화면에 보이는 순간 한 번 움직이는 효과: D-day에 형광펜 긋기, 모집 줄의 신청 마감 도장 찍기
   움직임 줄이기를 켠 사용자에게는 움직임 없이 바로 보여줌 */
if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const seen = new IntersectionObserver(list => list.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("on");
    seen.unobserve(e.target);
  }), { threshold: 0.4, rootMargin: "0px 0px -30% 0px" });
  document.querySelectorAll("#dday, .left, .full .stamp").forEach(n => { n.classList.add("wait-view"); seen.observe(n); });
}
