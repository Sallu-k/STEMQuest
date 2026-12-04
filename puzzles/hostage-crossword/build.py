# Hostage puzzle: Mirza's Crossword (Seminar Hall 2). Easy story + STEM clues; shaded squares spell the hidden word.
# On solving, the Keeper hands over 2 FAKE notebook pages (vague, single underline, reused page numbers 43/44).
# Builds hostage_crossword_print.html:  python build.py
import random, pathlib, html

HIDDEN = 'HELPER'
WORDS = [  # everyday words, easy dictionary-style clues, all fit the story (no tell objects: pen, file, badge, paper, coffee, clip)
    ('SCIENTIST', 'A person who does experiments in a lab'),
    ('MISSING',   'Lost; nobody knows where it is'),
    ('WATER',     'You drink it every day: H₂O'),
    ('NOTEBOOK',  'You write your class notes in it'),
    ('LIBRARY',   'Place where you borrow books'),
    ('LOCK',      'You open it with a key'),
    ('KEY',       'It opens a lock'),
    ('SECRET',    'Something you must not tell anyone'),
    ('CLUE',      'A small hint that helps solve a mystery'),
    ('DETECTIVE', 'Solves mysteries, like Sherlock Holmes'),
    ('CAMERA',    'You take pictures with it'),
    ('PHOTO',     'A picture taken with a camera'),
    ('ENVELOPE',  'You put a letter inside it before posting'),
]

def build(seed):
    rnd = random.Random(seed)
    words = sorted(WORDS, key=lambda w: -len(w[0]))
    first, rest = words[0], words[1:]
    rnd.shuffle(rest)
    grid, placed = {}, []
    def can(w, r, c, d):
        dr, dc = (0, 1) if d == 'A' else (1, 0)
        if grid.get((r - dr, c - dc)) or grid.get((r + dr * len(w), c + dc * len(w))): return False
        cross = 0
        for i, ch in enumerate(w):
            rr, cc = r + dr * i, c + dc * i
            g = grid.get((rr, cc))
            if g:
                if g != ch: return False
                cross += 1
            else:  # no side neighbours on a fresh square
                if grid.get((rr + dc, cc + dr)) or grid.get((rr - dc, cc - dr)): return False
        return cross
    def put(w, r, c, d, clue):
        dr, dc = (0, 1) if d == 'A' else (1, 0)
        for i, ch in enumerate(w): grid[(r + dr * i, c + dc * i)] = ch
        placed.append(dict(w=w, r=r, c=c, d=d, clue=clue))
    put(first[0], 0, 0, 'A', first[1])
    for w, clue in rest:
        opts = []
        for (r, c), ch in list(grid.items()):
            for i, x in enumerate(w):
                if x != ch: continue
                for d in 'AD':
                    rr, cc = (r, c - i) if d == 'A' else (r - i, c)
                    k = can(w, rr, cc, d)
                    if k: opts.append((k, rnd.random(), rr, cc, d))
        if not opts: return None
        opts.sort(reverse=True)
        _, _, r, c, d = opts[0]
        put(w, r, c, d, clue)
    rs = [r for r, _ in grid]; cs = [c for _, c in grid]
    h, w_ = max(rs) - min(rs) + 1, max(cs) - min(cs) + 1
    if h > 15 or w_ > 15: return None
    r0, c0 = min(rs), min(cs)
    grid = {(r - r0, c - c0): ch for (r, c), ch in grid.items()}
    for p in placed: p['r'] -= r0; p['c'] -= c0
    return grid, placed, h, w_

best = None
for seed in range(3000):
    b = build(seed)
    if b and (best is None or b[2] * b[3] < best[2] * best[3]): best = b
grid, placed, H, W = best

# numbering, row by row
starts = sorted({(p['r'], p['c']) for p in placed})
num = {rc: i + 1 for i, rc in enumerate(starts)}
for p in placed: p['n'] = num[(p['r'], p['c'])]
cells_of = lambda p: [(p['r'] + (i if p['d'] == 'D' else 0), p['c'] + (i if p['d'] == 'A' else 0)) for i in range(len(p['w']))]

# hidden word: one shaded square per letter, each from a different answer (retry until it fits)
for tryseed in range(500):
    rnd = random.Random(tryseed); shaded = []; used = set(); ok = True
    for k, ch in enumerate(HIDDEN):
        opts = [(p, rc) for p in placed if p['w'] not in used and p['w'] != HIDDEN for rc in cells_of(p)
                if grid[rc] == ch and rc not in [x[1] for x in shaded]]
        if not opts: ok = False; break
        p, rc = rnd.choice(opts); used.add(p['w']); shaded.append((k + 1, rc))
    if ok: break
assert ok, 'hidden word does not fit'
shade = {rc: k for k, rc in shaded}

def grid_html(fill):
    out = ['<table class="xw">']
    for r in range(H):
        out.append('<tr>')
        for c in range(W):
            ch = grid.get((r, c))
            if not ch: out.append('<td class="x"></td>'); continue
            n = f'<span class="n">{num[(r, c)]}</span>' if (r, c) in num else ''
            s = f'<span class="k">{shade[(r, c)]}</span>' if (r, c) in shade else ''
            out.append(f'<td class="{"s" if (r, c) in shade else ""}">{n}{s}<b>{ch if fill else ""}</b></td>')
        out.append('</tr>')
    return ''.join(out) + '</table>'

def clues(d):
    ps = sorted([p for p in placed if p['d'] == d], key=lambda p: p['n'])
    return ''.join(f'<li><b>{p["n"]}</b> {html.escape(p["clue"]) if False else p["clue"]} <i>({len(p["w"])})</i></li>' for p in ps)

def clues_key(d):
    ps = sorted([p for p in placed if p['d'] == d], key=lambda p: p['n'])
    return ', '.join(f'{p["n"]} {p["w"]}' for p in ps)

FAKES = [  # vague on purpose; both are exposed as fake by the leaked chat in the newspaper
    ('43', 'The helper’s day always starts the same way, and their papers remember every morning of it.'),
    ('44', 'The helper hates loose ends. Everything they carry is held together, nothing out of place.'),
]
fake_html = ''.join(f'''<div class="fake"><div class="pno">p.{n}</div>
  <p class="hand">{t}</p><div class="sig">R.M.<span class="one"></span></div></div>''' for n, t in FAKES)

page = f'''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Hostage Crossword · STEMQUEST</title>
<style>
@page{{size:A4;margin:12mm}}
*{{box-sizing:border-box}}
body{{font:14px/1.45 system-ui,Segoe UI,sans-serif;color:#1c1416;margin:0;background:#eee;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
.page{{background:#fff;width:186mm;margin:10px auto;padding:8mm;page-break-after:always;position:relative}}
.page:last-of-type{{page-break-after:auto}}
@media print{{body{{background:#fff}}.page{{margin:0;width:auto;padding:0}}.secret{{top:0!important;right:0!important}}}}
h1{{font:800 26px system-ui;letter-spacing:.06em;margin:0;text-transform:uppercase}}
.sub{{color:#7a6a6e;letter-spacing:.14em;font-size:11px;text-transform:uppercase;margin:2px 0 10px}}
h2{{font:800 12px system-ui;letter-spacing:.12em;text-transform:uppercase;color:#b3122e;margin:12px 0 5px}}
.quote{{font:italic 15px/1.5 Georgia,serif;border-left:4px solid #b3122e;background:#faf5f3;padding:6px 14px;margin:6px 0 10px}}
.xw{{border-collapse:collapse;margin:6px auto}}
.xw td{{width:31px;height:31px;border:1.5px solid #1c1416;position:relative;text-align:center;vertical-align:middle;padding:0}}
.xw td.x{{border:0;background:transparent}}
.xw td.s{{background:#d9d2d4}}
.xw .n{{position:absolute;top:1px;left:2px;font-size:9px;line-height:1}}
.xw .k{{position:absolute;bottom:1px;right:2px;font:700 9px system-ui;color:#fff;background:#b3122e;border-radius:50%;width:12px;height:12px;line-height:12px;text-align:center}}
.xw b{{font:700 17px ui-monospace,Consolas,monospace}}
.cl{{display:grid;grid-template-columns:1fr 1fr;gap:4px 20px}}
.cl ul{{list-style:none;margin:0;padding:0}}.cl li{{margin:3px 0}}.cl li b{{display:inline-block;min-width:20px}}.cl i{{color:#7a6a6e}}
.hid{{display:flex;gap:8px;justify-content:center;margin:6px 0}}.hid span{{width:40px;height:44px;border:2px solid #333;border-radius:6px;position:relative;background:#d9d2d4}}
.hid span i{{position:absolute;top:-8px;left:-8px;font:700 10px system-ui;font-style:normal;color:#fff;background:#b3122e;border-radius:50%;width:16px;height:16px;line-height:16px;text-align:center}}
.secret{{position:absolute;top:8mm;right:8mm;background:#b3122e;color:#fff;font-weight:800;padding:4px 10px;border-radius:6px;font-size:12px;letter-spacing:.1em}}
.code{{font:800 30px ui-monospace,Consolas,monospace;letter-spacing:.2em;text-align:center;border:3px solid #1f8a4c;border-radius:12px;padding:8px;margin:6px 0;color:#1f6b3d}}
.hint{{border:2px dashed #b3122e;border-radius:10px;padding:8px 14px;margin:5px 0}}
ul.k,ol{{margin:4px 0;padding-left:20px}}
.fakes{{display:grid;gap:10mm}}
.fake{{border:1px solid #bbb;background:repeating-linear-gradient(#fdfbf4 0 27px,#c9d8ea 27px 28px);height:118mm;position:relative;padding:44px 34px 0 64px}}
.fake::before{{content:"";position:absolute;left:46px;top:0;bottom:0;border-left:2px solid #e3a0a0}}
.pno{{position:absolute;top:10px;right:16px;font:italic 18px Georgia,serif}}
.hand{{font:24px/28px "Segoe Print","Comic Sans MS",cursive;color:#1b2f7a;margin:0}}
.sig{{font:28px "Segoe Print","Comic Sans MS",cursive;color:#1b2f7a;position:absolute;right:50px;bottom:34px}}
.sig .one{{display:block;border-top:2.5px solid #1b2f7a;margin-top:-4px}}
.cut{{text-align:center;color:#999;font-size:11px;margin:-6mm 0}}
.keeper .xw td{{width:25px;height:25px}}.keeper .xw b{{font-size:14px}}.keeper h2{{margin:9px 0 4px}}.keeper .hint{{padding:5px 12px}}.keeper .code{{font-size:24px;padding:4px}}
.foot{{margin-top:10px;text-align:center;color:#999;font-size:10px;letter-spacing:.2em}}
</style></head><body>

<section class="page">
  <h1>Mirza’s Crossword</h1><div class="sub">STEMQUEST · Round 3 · Seminar Hall 2 · for the team members kept behind</div>
  <div class="quote">“While your runner is out, you stay with me. Fill in my crossword. The grey squares spell the word I could never say out loud.” — The Archivist</div>
  {grid_html(False)}
  <div class="cl"><div><h2>Across</h2><ul>{clues('A')}</ul></div><div><h2>Down</h2><ul>{clues('D')}</ul></div></div>
  <h2>The grey squares, in order 1 → {len(HIDDEN)}</h2>
  <div class="hid">{''.join(f'<span><i>{k}</i></span>' for k in range(1, len(HIDDEN) + 1))}</div>
  <p style="text-align:center;margin:2px 0">Tell the Keeper the word. Split the clues between you; crossing letters check each other.</p>
</section>

<section class="page keeper">
  <div class="secret">KEEPER ONLY</div>
  <h1>Crossword · Keeper</h1><div class="sub">Seminar Hall 2 · do not show to teams</div>
  <h2>Hidden word</h2><div class="code">{HIDDEN}</div>
  {grid_html(True)}
  <p><b>Across:</b> {clues_key('A')}<br><b>Down:</b> {clues_key('D')}</p>
  <h2>When they say the word</h2>
  <ul class="k"><li><b>{HIDDEN}</b>: solved. Write the time. Hand over the <b>two pages</b> (fake p.43 and p.44), face down. Say nothing about them.</li>
  <li>Anything else: say only “Not yet. Check the grey squares.”</li></ul>
  <h2>Hint 1 (read exactly)</h2><div class="hint">“Start with the short words. They are everyday things.”</div>
  <h2>Hint 2 (read exactly)</h2><div class="hint">“Where two words cross, they share one letter. Fill the long words first and the rest will follow.”</div>
  <h2>The two pages are FAKE (do not tell anyone)</h2>
  <ul class="k"><li>They were planted by the helper: signed R.M. with <b>one</b> underline (real pages have two) and reused page numbers 43 and 44.</li>
  <li>p.43: “{FAKES[0][1]}” (coffee ring). p.44: “{FAKES[1][1]}” (paper clip). The leaked chat in the newspaper later says both are fake.</li></ul>
</section>

<section class="page">
  <div class="secret">PRINT · CUT · HAND OVER</div>
  <div class="fakes">{fake_html.replace('</div><div class="fake">', '</div><div class="cut">✂ - - - - - - - - - - - - - - - - - - - - - - - -</div><div class="fake">')}</div>
</section>
</body></html>'''
# two files only: team sheet and Keeper key (the fake pages are made separately)
import re as _re
head = page[:page.index('<body>') + 6]
secs = _re.findall(r'<section class="page[^"]*">[\s\S]*?</section>', page)
for name, sec in [('hostage_crossword_team', secs[0]), ('hostage_crossword_keeper', secs[1])]:
    pathlib.Path(__file__).with_name(name + '.html').write_text(head + sec + '</body></html>', encoding='utf-8')
print('grid', H, 'x', W, '| placed', len(placed), 'of', len(WORDS), '| hidden', HIDDEN, [ (k, grid[rc]) for k, rc in shaded])
