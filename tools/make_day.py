"""당일용 페이지 day.html을 index.html에서 만듭니다. index.html을 고친 뒤 저장소 폴더에서 실행하세요.
   python3 tools/make_day.py
   맨 위에 강의자료를 넣고, 그 아래는 index.html 전체가 그대로 이어집니다."""
import re

h = open("index.html", encoding="utf8").read()


def swap(pattern, new, flags=re.S):
    global h
    h, n = re.subn(pattern, lambda m: new, h, flags=flags)
    assert n == 1, (pattern, n)


TITLE = "2027 새내기약사 세미나 당일 안내"
TEXT = "강의자료, 프로그램, 오시는 길을 한곳에서 확인하세요."
swap(r"<title>.*?</title>", f"<title>{TITLE}</title>\n<meta name=\"robots\" content=\"noindex\">")
swap(r'<meta name="description"[^>]*>', f'<meta name="description" content="{TEXT}">')
swap(r'<meta property="og:title"[^>]*>', f'<meta property="og:title" content="{TITLE}">')
swap(r'<meta property="og:description"[^>]*>', f'<meta property="og:description" content="{TEXT}">')
swap(r"img/og-2\.png", "img/og-day-8.png")
swap(r"<!DOCTYPE html>", "<!DOCTYPE html>\n<!-- 직접 고치지 마세요. index.html을 고치고 tools/make_day.py로 다시 만듭니다 -->")
swap(r"<body>", '<body class="daypage">')
swap(r'href="#top" class="logo"', 'href="#materials" class="logo"')
swap(r'<a href="#program">프로그램</a>', '<a href="#materials">강의자료</a><a href="#program">프로그램</a>')
swap(r'<section class="hero band" id="top">', """<section class="band" id="materials">
  <p class="name">2027 새내기약사 세미나</p>
  <h2>강의자료<i aria-hidden="true"></i></h2>
  <p class="big">세미나 당일에 내려받을 수 있어요</p>
  <p id="mwhen"></p>
  <ul class="files" id="mlist"></ul>
</section>

<section class="hero band" id="top">""")
# 당일에는 신청할 일이 없으므로 제목 아래 신청 버튼을 뺌
swap(r'\n *<div class="row"><a class="btn" data-link="applyUrl">[^<]*</a></div>', "")
swap(r"<noscript>", """<dialog id="lock" aria-labelledby="lockname"><h3 id="lockname"></h3>
  <form id="lockform"><label for="pw">세미나 현장에서 안내받은 암호를 입력해 주세요.</label><input id="pw" type="password" autocomplete="off" required><p id="lockmsg" role="status"></p>
  <div class="row"><button class="btn" id="lockgo">내려받기</button><button class="btn white" type="button" id="lockclose">닫기</button></div></form></dialog>
<dialog id="opens" aria-labelledby="opensname"><h3 id="opensname">강의자료는 행사 당일에<br>공개될 예정입니다</h3><p>당일 오후 4시부터 이 페이지에서 내려받을 수 있어요.</p><button class="btn" type="button" id="opensclose">확인</button></dialog>
<noscript>""")
v = re.search(r"app\.js\?v=(\d+)", h).group(1)
swap(r'<script src="app\.js', f'<script src="lock.js?v={v}"></script>\n<script src="app.js')
open("day.html", "w", encoding="utf8").write(h)
