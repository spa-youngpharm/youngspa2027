"""당일용 페이지 day.html을 index.html에서 만듭니다. index.html을 고친 뒤 저장소 폴더에서 실행하세요.
   python3 tools/make_day.py
   첫 화면(소개, 신청 버튼)을 빼고 맨 위에 강의자료를 넣습니다. 프로그램부터 아래는 index.html과 같습니다."""
import re

h = open("index.html", encoding="utf8").read()


def swap(pattern, new, flags=re.S):
    global h
    h, n = re.subn(pattern, lambda m: new, h, flags=flags)
    assert n == 1, (pattern, n)


TITLE = "강의자료 | 2027 새내기약사 세미나"
TEXT = "세미나 당일에 강의자료를 내려받고 프로그램을 확인하는 페이지입니다."
swap(r"<title>.*?</title>", f"<title>{TITLE}</title>\n<meta name=\"robots\" content=\"noindex\">")
swap(r'<meta name="description"[^>]*>', f'<meta name="description" content="{TEXT}">')
swap(r'<meta property="og:title"[^>]*>', f'<meta property="og:title" content="{TITLE}">')
swap(r'<meta property="og:description"[^>]*>', f'<meta property="og:description" content="{TEXT}">')
swap(r"<!DOCTYPE html>", "<!DOCTYPE html>\n<!-- 직접 고치지 마세요. index.html을 고치고 tools/make_day.py로 다시 만듭니다 -->")
swap(r"<body>", '<body class="daypage">')
swap(r'href="#top" class="logo"', 'href="#materials" class="logo"')
swap(r'<a href="#program">프로그램</a>', '<a href="#materials">강의자료</a><a href="#program">프로그램</a>')
swap(r'  <a class="btn small" data-link="applyUrl">[^<]*</a>\n', "")
swap(r'<section class="hero band" id="top">.*?</section>\n', """<section class="band" id="materials">
  <p class="name">2027 새내기약사 세미나</p>
  <h1>강의자료</h1>
  <p class="big">세미나 당일에 내려받을 수 있어요</p>
  <p id="mwhen"></p>
  <ul class="files" id="mlist"></ul>
</section>
""")
swap(r"<noscript>", """<dialog id="lock" aria-labelledby="lockname"><h3 id="lockname"></h3>
  <form id="lockform"><label for="pw">세미나 현장에서 안내받은 암호를 입력해 주세요.</label><input id="pw" type="password" autocomplete="off" required><p id="lockmsg" role="status"></p>
  <div class="row"><button class="btn" id="lockgo">내려받기</button><button class="btn white" type="button" id="lockclose">닫기</button></div></form></dialog>
<noscript>""")
v = re.search(r"app\.js\?v=(\d+)", h).group(1)
swap(r'<script src="app\.js', f'<script src="lock.js?v={v}"></script>\n<script src="app.js')
open("day.html", "w", encoding="utf8").write(h)
