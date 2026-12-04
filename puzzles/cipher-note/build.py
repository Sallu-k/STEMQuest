"""Builds the Counting Code puzzle: team sheet, demo and Keeper answer (HTML).
Change PLAIN (and run this, then print the PDFs) to use another sentence.
Usage: python build.py"""
import string, os
HERE = os.path.dirname(os.path.abspath(__file__))
A = string.ascii_uppercase

PLAIN = "I M POSTER HIDES IN THE LIBRARY BOX"   # the hidden message
KEY = [5, 2, 6]                                 # the counting pattern (imposter badge 526)
DPLAIN, DKEY = "WE ARE READY", [3, 1, 4]        # demo only: a different message and pattern

def enc(msg, key):
    out, k = [], 0
    for ch in msg:
        if ch.isalpha():
            out.append(A[(A.index(ch) + key[k % len(key)]) % 26]); k += 1
        else:
            out.append(ch)
    return ''.join(out)

CIPH, DCIPH = enc(PLAIN, KEY), enc(DPLAIN, DKEY)
assert enc(CIPH, [-x for x in KEY]) == PLAIN
CSS = open(os.path.join(HERE, 'style.css'), encoding='utf-8').read()

def strip():
    cells = ['<span class="w">' + c + '</span>' for c in "VWXYZ"] + [f'<span>{c}<small>{i+1}</small></span>' for i, c in enumerate(A)]
    return ('<div class="strip">' + ''.join(cells) + '</div><div style="font-size:12px;color:#666">'
            'Grey letters: when you count back past <b>A</b>, carry on from <b>Z</b>, Y, X …</div>')

def grid(ciph, key, show_keys, show_ans=None):
    out, k, pw = [], 0, (show_ans or '').split(' ')
    for wi, w in enumerate(ciph.split(' ')):
        cols = []
        for li, ch in enumerate(w):
            kk = str(key[k % len(key)]) if k < show_keys else ''
            aa = pw[wi][li] if show_ans else ''
            cols.append(f'<div class="col"><i>{ch}</i><i class="k">{kk}</i><i class="a">{aa}</i></div>'); k += 1
        out.append('<div class="word">' + ''.join(cols) + '</div>')
    return ('<div style="display:flex;align-items:flex-start"><div class="lbl"><span>Code</span><span style="color:#b3122e">Count</span>'
            '<span>Letter</span></div><div class="grid" style="margin:0">' + ''.join(out) + '</div></div>')

def pattern(key):
    b = ''.join(f'<b>{n}</b>' for n in key)
    return f'<div class="pat">{b}<span>→ then again →</span>{b}<span>→ …</span></div>'

def doc(title, body):
    return f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>{title}</title><style>{CSS}</style></head><body>{body}</body></html>'

def write(name, html):
    open(os.path.join(HERE, name), 'w', encoding='utf-8').write(html)

# ---------- team sheet ----------
write('cipher_note_print.html', doc('The Counting Code · STEMQUEST', f'''<section class="page">
<h1>The Counting Code</h1><div class="sub">STEMQUEST · Round 3 · a note slipped under the door</div>
<div class="note">Someone pushed this note under the door. It is written in a counting code: every letter was moved forward a few places in the alphabet. Undo it and you will know where to look next.</div>
<h2>The note</h2>
<div class="code">{CIPH}</div>
<h2>The counting pattern</h2>
{pattern(KEY)}
<h2>How to decode</h2>
<ol class="steps">
<li>Under each code letter, write the pattern numbers in order: <b>{', '.join(map(str, KEY + KEY))} …</b> The first three are done for you. Spaces get no number, and the pattern does not restart at a new word.</li>
<li>For each letter, <b>count BACK</b> that many letters in the alphabet. Example: <span class="mono">H</span> with <span class="mono">2</span> → G, <b>F</b>.</li>
<li>Write the new letter in the bottom box. If you go past <b>A</b>, carry on from <b>Z</b>.</li>
</ol>
{strip()}
<h2>Work it out</h2>
{grid(CIPH, KEY, 3)}
<h2>The message</h2>
<div class="ans"></div>
<div class="tip"><b>Tips:</b> split the work: one of you writes all the numbers, the others decode a word each. Every word you get should be a real English word: if it isn't, recount that letter. Then read the message out loud, fast.</div>
<div class="foot">STEMQUEST TEAM</div>
</section>'''))

# ---------- demo ----------
rows, k = [], 0
for ch in DCIPH.replace(' ', ''):
    n = DKEY[k % len(DKEY)]; i = A.index(ch); path = ' → '.join(A[(i - j) % 26] for j in range(1, n + 1))
    note = '<b>Passed A, so carry on from Z</b>' if i - n < 0 else ''
    rows.append(f'<tr><td class="mono" style="font-size:18px">{ch}</td><td class="mono" style="color:#b3122e;font-size:18px">{n}</td>'
                f'<td>{ch} → {path}</td><td class="mono" style="font-size:18px">{A[(i - n) % 26]}</td><td>{note}</td></tr>'); k += 1
write('cipher_note_demo.html', doc('Counting Code · Demo · STEMQUEST', f'''<section class="page">
<h1>How to solve a counting code</h1><div class="sub">STEMQUEST · demo · a practice example, not the real note</div>
<div class="note">A counting code moves every letter forward a few places in the alphabet, following a repeating pattern of numbers. To read it, you move each letter <b>back</b> by the same numbers.</div>
<h2>Practice note</h2>
<div class="code">{DCIPH}</div>
<h2>Its pattern</h2>
{pattern(DKEY)}
<h2>Step 1 · write the pattern under the letters</h2>
<p>Go along the letters and write {', '.join(map(str, DKEY + DKEY))} … under them. Spaces get no number, and the pattern does <b>not</b> restart at a new word: look how “ARE” starts with 4, not 3.</p>
{grid(DCIPH, DKEY, 99)}
<h2>Step 2 · count back for each letter</h2>
<p>Use the alphabet strip. Put your finger on the code letter and step back as many letters as the number says.</p>
{strip()}
<table style="margin-top:8px"><tr><th>Code</th><th>Count</th><th>Steps back</th><th>Letter</th><th></th></tr>{''.join(rows)}</table>
<h2>Step 3 · read it</h2>
{grid(DCIPH, DKEY, 99, DPLAIN)}
<p style="font-size:18px;margin:6px 0">The practice note says: <b class="mono">{DPLAIN}</b></p>
<div class="tip"><b>Remember:</b> back, not forward · the pattern never resets at a new word · past A, carry on from Z · every word should be a real word, so if one isn't, recount it.</div>
<div class="foot">STEMQUEST TEAM</div>
</section>'''))

# ---------- keeper answer ----------
wraps, k = [], 0
for pos, ch in enumerate(CIPH.replace(' ', '')):
    n = KEY[k % len(KEY)]; i = A.index(ch)
    if i - n < 0:
        wraps.append(f'letter {pos+1} ({ch} with {n}): ' + ' → '.join([ch] + [A[(i - j) % 26] for j in range(1, n + 1)]))
    k += 1
wrap_html = ''.join(f'<li>Wrap past A at {w}</li>' for w in wraps) or '<li>No letter needs the wrap past A.</li>'
write('cipher_note_key.html', doc('Counting Code · Keeper answer · STEMQUEST', f'''<section class="page"><div class="secret">KEEPER ONLY</div>
<h1>The Counting Code · Answer</h1><div class="sub">STEMQUEST · Round 3 · do not show to teams</div>
<div class="code">{CIPH}</div>
<p>Pattern <b>{' '.join(map(str, KEY))}</b> (the imposter's badge number), counted back, repeating across words.</p>
{grid(CIPH, KEY, 99, PLAIN)}
<h2>Answer</h2><div class="code" style="border-color:#b3122e">{PLAIN}</div>
<p>Accept with or without spaces (case ignored). “I M POSTER” said fast = <b>IMPOSTER</b>. The team should then look for the poster in the library box.</p>
<h2>If a team is stuck</h2><ul><li>Check they count <b>back</b>, not forward.</li><li>Check the pattern carries on across spaces (it does not restart at each word).</li>{wrap_html}</ul>
<div class="foot">STEMQUEST TEAM</div></section>'''))
print(CIPH)
