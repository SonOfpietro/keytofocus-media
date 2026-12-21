"""Dźwięk do rolki „Prezenty” – wszystko syntezowane (numpy/scipy), czasy z timeline.json.
Nowy pomysł: rytm z pakowania (papier, taśma, nożyczki, wstążka) i ciepłe pizzicato w G-dur z małym klarnetem
(nieparzyste harmoniczne, oddech), własny, prosty motyw – bez cytatów z kolęd.
Hak: pizzicato „na palcach” + szelest papieru zawijającego klucz, wstążka, kokarda. Blokada: muzyka milknie,
„tuk” kciuka, głuche „bum”, dwie opadające nuty. Stos: skradające się pizzicato i dzwoneczek klucza w pudełku.
Potrząsanie: grzechotanie (cztery razy) i pytająca nuta. Wzruszenie ramion: klarnet „no cóż”.
Montaż: szybkie ósemki, na każdą paczkę „szur–pac” i nuta w górę. Gotowe: akord G z dzwonkami.
Kalendarz: wyrwana kartka. Wigilia: ciepła plama Cmaj9, skarpety „fff”, klucz: brzęk i zatrzymanie muzyki,
zdziwione „oj” klarnetu, śmiech – pasaż w górę. Plansza końcowa: G6/9 i dwa dzwoneczki. Pisze mix.wav."""
import json, wave
import numpy as np
from scipy.signal import butter, sosfilt

TL = json.load(open('timeline.json'))
SR, DUR = 48000, TL['duration']
S, E = TL['scenes'], TL['events']
n = int(SR * DUR); rng = np.random.default_rng(2412)
def lp(x, fc, o=2): return sosfilt(butter(o, fc, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, fc, o=2): return sosfilt(butter(o, fc, 'high', fs=SR, output='sos'), x, axis=0)
def bp(x, f1, f2, o=2): return sosfilt(butter(o, [f1, f2], 'band', fs=SR, output='sos'), x, axis=0)
def mf(m): return 440 * 2 ** ((m - 69) / 12)
def tt(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR))

out = np.zeros((n, 2)); send = np.zeros((n, 2))
def place(buf, sig, at, g, pan):
    i0 = int(at * SR); m = min(len(sig), n - i0)
    if m <= 0 or i0 < 0: return
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i0:i0 + m] += np.stack([sig[:m] * l, sig[:m] * r], 1) * 1.414 * g
def add(sig, at, g, pan=0.0, rev=.25):
    place(out, sig, at, g, pan); place(send, sig, at, g * rev, pan)

# ── instrumenty
def pizz(m, dur=.55, vel=1.0):                  # szarpana struna: harmoniczne gasnące tym szybciej, im wyższe + drewniane „tk”
    x = tt(dur); f = mf(m); s = np.zeros(len(x))
    for h in range(1, 9):
        if f * h < 9000: s += np.sin(2 * np.pi * f * h * x * (1 + .0004 * h * h)) * np.exp(-x * (5 + 3.2 * h)) / h ** 1.25
    s += .35 * vel * bp(rng.standard_normal(len(x)), 500, 2500) * np.exp(-x * 160)
    a = int(.002 * SR); s[:a] *= np.linspace(0, 1, a); r = int(.04 * SR); s[-r:] *= np.linspace(1, 0, r); return s
def clar(m, dur, m1=None, vib=.12):             # mały klarnet: nieparzyste harmoniczne, miękki atak, oddech
    x = tt(dur); mm = np.full(len(x), float(m)) if m1 is None else m + (m1 - m) * np.clip((x / dur - .25) / .5, 0, 1)
    mm = mm + vib * np.sin(2 * np.pi * 5.2 * x) * np.clip((x - .18) / .2, 0, 1); ph = 2 * np.pi * np.cumsum(mf(mm)) / SR
    s = np.sin(ph) + .42 * np.sin(3 * ph) + .2 * np.sin(5 * ph) + .08 * np.sin(7 * ph) + .06 * np.sin(2 * ph)
    s += .05 * bp(rng.standard_normal(len(x)), 1000, 4000)
    env = np.minimum(1, x / .03) * np.minimum(1, (dur - x) / .07); return lp(s * env, 3600) * .6
def bell(m, dur=1.8):
    x = tt(dur); f = mf(m); s = np.sin(2 * np.pi * f * x + 1.1 * np.exp(-x * 6) * np.sin(2 * np.pi * f * 3.5 * x)) * np.exp(-x * 2.6)
    a = int(.002 * SR); s[:a] *= np.linspace(0, 1, a); return s
def pad(ms, dur, cut=1500, atk=.35):
    x = tt(dur); s = np.zeros(len(x))
    for m in ms:
        for d in (-.08, .07): s += 2 * ((x * mf(m + d) + rng.random()) % 1) - 1
    s = lp(s, cut) / (2 * len(ms)); a = int(atk * SR); s[:a] *= np.linspace(0, 1, a); r = int(min(.5, dur / 3) * SR); s[-r:] *= np.linspace(1, 0, r); return s
def paper(d, f1=1200, f2=9000, grain=60):       # szelest: szum z losowymi „zagięciami”
    x = tt(d); g = np.interp(x, np.linspace(0, d, max(3, int(d * grain))), rng.random(max(3, int(d * grain))) ** 2.2)
    return bp(rng.standard_normal(len(x)), f1, f2) * g * np.sin(np.pi * x / d) ** .6
def thud(f0=110, d=.22, br=900): x = tt(d); return np.sin(2 * np.pi * f0 * x * (1 - .3 * x / d)) * np.exp(-x * 26) + .5 * lp(rng.standard_normal(len(x)), br) * np.exp(-x * 48)
def snip(): x = tt(.09); return bp(rng.standard_normal(len(x)), 3500, 11000) * (np.exp(-x * 90) + .8 * np.exp(-np.abs(x - .05) * 260))
def shaker(v=1): x = tt(.07); return bp(rng.standard_normal(len(x)), 5000, 12000) * np.minimum(1, x / .012) * np.exp(-x * 60) * v
def jingle(k=5, spread=.05):                    # brzęk kluczy: krótkie metaliczne alikwoty
    x = tt(.7); s = np.zeros(len(x))
    for i in range(k):
        t0 = i * spread * (0.7 + .6 * rng.random()); y = np.clip(x - t0, 0, None); on = x >= t0
        for f in (3100, 4270, 5630, 7390): s += on * np.sin(2 * np.pi * f * (1 + .05 * rng.random()) * y) * np.exp(-y * 22) * (.6 + .4 * rng.random()) / 4
    return s
B = .22                                         # ósemka (tak samo szybko lecą paczki w montażu)

# ── pokój: ciche trzaskanie ciepła i oddech wnętrza
x = np.arange(n) / SR
room = lp(rng.standard_normal(n), 420) * .011; out += room[:, None]

# 1. hak: pizzicato na palcach + pakowanie klucza
bass = [43, 50, 47, 50, 48, 55, 50, 54, 43, 50, 47, 50]
for i, m in enumerate(bass):
    at = .02 + i * B * 1.0
    if at < S['lock'][0] - .15: add(pizz(m + 12, .5), at, .17, -.15, .2)
for at, m in [(0.02, 74), (.46, 71), (.68, 74), (.9, 79), (1.34, 78), (1.56, 76), (1.78, 74), (2.22, 71), (2.44, 67)]:
    add(pizz(m, .5, .8), at, .11, .2, .35)
for i in range(12): add(shaker(.7 if i % 2 else 1), .02 + i * B, .018, .4, .1)
add(paper(.42), E['fold1'], .16, -.35, .15); add(thud(170, .1, 1800), E['fold1'] + .34, .07, -.2, .1)
add(paper(.42), E['fold2'], .16, .35, .15); add(thud(170, .1, 1800), E['fold2'] + .34, .07, .2, .1)
rx = tt(.26); add(bp(rng.standard_normal(len(rx)), 2500, 9000) * (.5 + .5 * np.sin(2 * np.pi * 70 * rx)) * np.sin(np.pi * rx / .26), E['ribbon'], .07, 0, .15)
add(bell(91, .9), E['bow'] + .1, .05, 0, .5)
add(paper(.34, 500, 4000), E['topile'], .07, -.4, .1); add(thud(120, .2, 900), E['topile'] + .36, .16, -.55, .2)
add(thud(420, .06, 3000), E['pickup'] + .22, .08, .3, .1)

# 2. blokada – muzyka milknie
add(thud(700, .04, 4000), S['lock'][0] + .06, .09, .3, .05)
add(thud(82, .34, 700), E['lock'], .34, 0, .25)
xx = tt(.07); add(bp(rng.standard_normal(len(xx)), 1500, 6000) * np.exp(-xx * 80), E['lock'] + .02, .1, 0, .2)
add(clar(69, .26), E['lock'] + .28, .10, 0, .35); add(clar(63, .5, 62.4), E['lock'] + .56, .10, 0, .4)

# 3. stos: skradanie się, klucz dzwoni w pudełku
for i, m in enumerate([55, 58, 61, 62, 61, 58]): add(pizz(m, .4, .9), S['pile'][0] + .03 + i * B, .16, -.3 + .12 * i, .3)
add(jingle(4, .06), E['xray'] + .05, .045, .3, .7); add(bell(86, 1.1), E['xray'] + .02, .05, .3, .6)

# 4. potrząsanie paczką: coś w środku grzechocze, ale to nie klucz
for i, at in enumerate(TL['shakes']):
    add(paper(.13, 500, 5000, 90), at, .22, .35, .1)
    for j in range(3): add(thud(260 + 50 * rng.random(), .05, 2200), at + .03 + j * .035, .15, .35, .15)
add(clar(62, .12), TL['shakes'][3] + .2, .11, .1, .3); add(clar(66, .26, 67.2), TL['shakes'][3] + .34, .12, .1, .35)

# 5. „Przecież nie będę ich rozpakowywać.”
add(thud(130, .18, 900), E['shrug'] + .08, .12, 0, .2)
add(clar(71, .2), E['shrug'] + .22, .10, 0, .3); add(clar(69, .16), E['shrug'] + .44, .09, 0, .3); add(clar(67, .42, 66.6), E['shrug'] + .62, .10, 0, .4)
for i, m in enumerate([55, 62, 59]): add(pizz(m, .6), E['shrug'] + .22 + i * .2, .13, -.2, .3)
add(paper(.4), E['next'] + .02, .10, -.2, .15)
for i, m in enumerate([50, 52, 54, 57]): add(pizz(m + 12, .35), S['montage'][0] - .68 + i * .17, .10 + .02 * i, -.1, .25)

# 6. montaż: ósemki, paczka za paczką
for i, m in enumerate([55, 62, 59, 62, 60, 67]): add(pizz(m, .35), S['montage'][0] + .08 + i * B, .19, -.2, .2)
for i, (at, m) in enumerate(zip(TL['pops'], [67, 71, 74, 76, 79])):
    add(paper(.2, 1500, 9000, 90), at - .1, .11, -.3, .1); add(snip(), at - .02, .06, -.4, .1)
    add(pizz(m + 12, .45), at, .13, .1, .35); add(thud(150, .14, 1200), at + .22, .10, .5, .15); add(shaker(1), at + .11, .03, .4, .1)

# 7. gotowe dzień wcześniej
T = S['done'][0] + .02
add(pad([43, 55, 59, 62, 66, 69], 2.2, 2000, .04), T, .22, 0, .5)
for i, m in enumerate([67, 71, 74, 79, 83]): add(bell(m + 12, 1.6), T + i * .06, .055, -.3 + .15 * i, .55); add(pizz(m, .7), T + i * .06, .09, -.3 + .15 * i, .35)
for at, m, d in [(.42, 74, .2), (.64, 76, .2), (.86, 79, .42), (1.3, 78, .18), (1.5, 74, .4)]: add(clar(m, d), T + at, .085, .1, .4)
for i in range(7): add(shaker(.8), T + .22 * i + .11, .016, .4, .1)
add(paper(.34, 1800, 11000, 120), E['tear'] - .03, .26, .1, .2); add(paper(.4, 600, 4000, 30), E['tear'] + .24, .06, .3, .2)

# 8. Wigilia
V, LEN = S['eve'][0], S['eve'][1] - S['eve'][0]
add(pad([48, 55, 59, 62, 64], E['key'] - V + .15, 1500, .25), V, .22, 0, .55)
for i, m in enumerate([76, 79, 83, 86]): add(bell(m, 1.3), V + .06 + i * .25, .04, -.3 + .2 * i, .6)
add(paper(.45, 900, 7000), E['socks'] - .02, .12, -.4, .2); add(clar(67, .16), E['socks'] + .5, .07, -.1, .35); add(clar(71, .3), E['socks'] + .7, .07, -.1, .4)
add(jingle(6, .06), E['key'] + .02, .15, .4, .6); add(bell(91, 1.4), E['key'] + .08, .06, .4, .6)
add(clar(74, .34, 79), E['gasp'] + .16, .10, 0, .4)
for i, m in enumerate([67, 71, 74, 76, 79, 83]): add(pizz(m, .6), E['laugh'] + .04 + i * .075, .13, -.3 + .12 * i, .35)
add(pad([43, 55, 59, 62, 64, 69], 1.3, 2000, .08), E['laugh'] + .04, .19, 0, .5)

# przejścia
for cu in TL['cuts']: xx = tt(.26); add(bp(rng.standard_normal(len(xx)), 500, 4000) * np.sin(np.pi * xx / .26) ** 2, cu - .15, .02, 0, .1)

# 9. plansza końcowa: G6/9
Z = S['end'][0]
add(bell(86, 2.0), Z + .06, .10, -.1, .6); add(bell(91, 2.0), Z + .28, .09, .1, .6)
add(pizz(43 + 12, .9), Z + .06, .2, 0, .3); add(pad([43, 55, 59, 62, 64, 69], 2.2, 1700, .06), Z + .05, .19, 0, .5)
for i, m in enumerate([67, 71, 74, 76, 81]): add(pizz(m, .8), Z + .08 + i * .055, .09, -.3 + .15 * i, .45)

# ── pogłos i mastering
k = int(1.5 * SR); xk = np.arange(k) / SR
ir = np.stack([rng.standard_normal(k) * np.exp(-xk * 3.8), rng.standard_normal(k) * np.exp(-xk * 3.6)], 1); ir = lp(ir, 5200); ir /= np.sqrt((ir ** 2).sum(0))
nf = 1 << int(np.ceil(np.log2(n + k))); wet = np.zeros_like(send)
for ch in range(2): wet[:, ch] = np.fft.irfft(np.fft.rfft(send[:, ch], nf) * np.fft.rfft(ir[:, ch], nf), nf)[:n]
mix = hp(out + wet * .6, 32)
fk = int(.01 * SR); mix[:fk] *= np.linspace(0, 1, fk)[:, None]; fe = int(.4 * SR); mix[-fe:] *= np.linspace(1, 0, fe)[:, None]
pk = np.percentile(np.abs(mix), 99.97); mix = np.tanh(mix / pk * .95) * .9
with wave.open('mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
r = lambda a, b: 20 * np.log10(np.sqrt((mix[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9)
for key, (a, b) in S.items(): print(f'{key:8s} {r(a, b):6.1f} dB')
