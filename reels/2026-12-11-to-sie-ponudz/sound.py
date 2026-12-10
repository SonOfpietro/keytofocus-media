"""Dźwięk do rolki „To się ponudź” – wszystko syntezowane (numpy/scipy), czasy z timeline.json.
Nuda: deszcz o szybę (w pokoju stłumiony, za oknem jasny i bliski), suche tik-tak zegara, westchnienie,
leniwy motyw pozytywki w a-moll (dwa dźwięki w kółko). Wyścig kropel – dwa opadające „plumknięcia”, dzwoneczek mety.
Pomysł: zegar milknie, harfa w górę (A-dur). Majsterkowanie: marimba + pizzicato basu D → G → A,
skrzypiący flamaster, taśma, „pyk” dzioba, „tok” kubków, gwizd spadającego durszlaka i metaliczne „bęc”.
Start: odliczanie 3-2-1, szum startu, dudnienie; deszcz znika, wchodzi kosmiczny pad D-dur i iskry dzwonków.
„Obiad!” – dwa puknięcia w drzwi (pad przycicha), „Jestem na Marsie” – motyw marimby wraca jako puenta. Pisze mix.wav."""
import json, wave
import numpy as np
from scipy.signal import butter, sosfilt

TL = json.load(open('timeline.json'))
SR, DUR = 48000, TL['duration']
S, E = TL['scenes'], TL['events']
n = int(SR * DUR); t = np.arange(n) / SR
rng = np.random.default_rng(1211)
def lp(x, fc, o=2): return sosfilt(butter(o, fc, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, fc, o=2): return sosfilt(butter(o, fc, 'high', fs=SR, output='sos'), x, axis=0)
def bp(x, f1, f2, o=2): return sosfilt(butter(o, [f1, f2], 'band', fs=SR, output='sos'), x, axis=0)
def mf(m): return 440 * 2 ** ((m - 69) / 12)
def tt(d): return np.arange(int(d * SR)) / SR
def env_seg(a0, a1, fi=.2, fo=.3):
    x = np.zeros(n); i0, i1 = int(a0 * SR), int(min(DUR, a1) * SR); L = (i1 - i0) / SR; xx = np.arange(i1 - i0) / SR
    x[i0:i1] = np.minimum(1, xx / max(fi, 1e-3)) * np.minimum(1, (L - xx) / max(fo, 1e-3)); return x

out = np.zeros((n, 2)); send = np.zeros((n, 2))
def place(buf, sig, at, g, pan=0.0):
    i0 = int(at * SR); m = min(len(sig), n - i0)
    if m <= 0 or i0 < 0: return
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i0:i0 + m] += np.stack([sig[:m] * l, sig[:m] * r], 1) * 1.414 * g
def add(sig, at, g, pan=0.0, rev=.25):
    place(out, sig, at, g, pan); place(send, sig, at, g * rev, pan)

# ── instrumenty
def marimba(m, dur=.9):                      # drewniana sztabka: podstawa + 4. i 10. alikwot, szybkie wygaszanie
    x = tt(dur); f = mf(m)
    s = np.sin(2 * np.pi * f * x) * np.exp(-x * 7) + .35 * np.sin(2 * np.pi * f * 3.93 * x) * np.exp(-x * 22) + .08 * np.sin(2 * np.pi * f * 9.2 * x) * np.exp(-x * 50)
    s[:int(.003 * SR)] *= np.linspace(0, 1, int(.003 * SR)); return s
def musicbox(m, dur=1.6):                    # pozytywka: czysty ton + metaliczny alikwot
    x = tt(dur); f = mf(m)
    s = (np.sin(2 * np.pi * f * x) + .4 * np.sin(2 * np.pi * f * 5.4 * x) * np.exp(-x * 9)) * np.exp(-x * 3.2)
    s[:int(.002 * SR)] *= np.linspace(0, 1, int(.002 * SR)); return s
def pluck(m, dur=1.0, bright=1.0):           # harfa/pizzicato: harmoniczne o malejących wygaszeniach
    x = tt(dur); f = mf(m)
    s = sum((1 / h) ** (1.3 / bright) * np.sin(2 * np.pi * f * h * x) * np.exp(-x * (3 + 4 * h)) for h in range(1, 7))
    s[:int(.004 * SR)] *= np.linspace(0, 1, int(.004 * SR)); return s
def glock(m, dur=1.6):
    x = tt(dur); f = mf(m); idx = 1.2 * np.exp(-x * 5)
    s = np.sin(2 * np.pi * f * x + idx * np.sin(2 * np.pi * f * 3.5 * x)) * np.exp(-x * 2.6)
    s[:int(.002 * SR)] *= np.linspace(0, 1, int(.002 * SR)); return s
def knock(f0=170, dur=.16):
    x = tt(dur); return np.sin(2 * np.pi * f0 * x) * np.exp(-x * 38) + .7 * bp(rng.standard_normal(len(x)), 250, 1800) * np.exp(-x * 70)

# ── deszcz: szum (w pokoju stłumiony, za oknem jasny) + pojedyncze krople o szybę
rain_raw = bp(rng.standard_normal(n), 400, 9000, 2) * (1 + .25 * lp(rng.standard_normal(n), 3))
inside = env_seg(0, S['window'][0] + .05, .05, .12) + env_seg(S['discover'][0] - .05, E['liftoff'] + .6, .12, .5)
outside = env_seg(S['window'][0] - .02, S['window'][1] + .02, .08, .08)
floor_k = 1 - .45 * env_seg(S['floor'][0], S['floor'][1], .1, .1)
room_rain = lp(rain_raw, 1600, 2) * inside * floor_k
out_rain = hp(rain_raw, 900) * outside
place(out, room_rain, 0, .07, -.1); place(out, out_rain, 0, .075, 0); place(send, out_rain, 0, .03, 0)
for i in range(150):                                   # krople o szybę
    at = rng.uniform(0, E['liftoff'] + .2); win = S['window'][0] <= at < S['window'][1]
    x = tt(.05); f = rng.uniform(1800, 4800); d = np.sin(2 * np.pi * f * x) * np.exp(-x * 120) + .3 * hp(rng.standard_normal(len(x)), 3000) * np.exp(-x * 200)
    if not win: d = lp(d, 2500)
    add(d, at, (.03 if win else .012) * rng.uniform(.5, 1), rng.uniform(-.6, .6), .1)

# ── zegar: suche tik-tak, milknie przy pomyśle
for i, tk in enumerate(TL['ticks']):
    x = tt(.05); f = 2400 if i % 2 == 0 else 1950
    tick = np.sin(2 * np.pi * f * x) * np.exp(-x * 160) + .5 * bp(rng.standard_normal(len(x)), 1500, 6000) * np.exp(-x * 220)
    g = .06 if S['window'][0] <= tk < S['window'][1] else .11
    add(tick, tk, g, .4, .04)

# ── hak: westchnienie, „to się ponudź” (dwa ciężkie dźwięki), opadnięcie ramion
x = tt(.7); sigh = bp(rng.standard_normal(len(x)), 350, 1600) * np.sin(np.pi * np.minimum(1, x / .7)) ** 1.5 * np.linspace(1, .4, len(x))
add(sigh, E['sigh'], .07, -.05, .2)
add(marimba(45, 1.2), E['reply'] + .02, .16, .25, .3)       # A2
add(marimba(40, 1.4), E['reply'] + .3, .18, .25, .3)        # E2 – „po-nudź”
x = tt(.25); add(lp(rng.standard_normal(len(x)), 500) * np.exp(-x * 20), E['slump'] + .05, .08, 0, .1)

# ── nuda: leniwa pozytywka w a-moll (E-C, D-H) aż do wyścigu
BORE = [(64, 0), (60, .55), (62, 1.1), (59, 1.65)]
for rep, a0 in enumerate([1.75, 3.95]):
    for m, dt in BORE: add(musicbox(m + 12), a0 + dt, .07 - .01 * rep, -.25 + .15 * (m % 3), .45)
add(musicbox(76), S['floor'][0] + .3, .045, .3, .5)          # „pęknięcia” – trzy krótkie plinki
add(musicbox(79), S['floor'][0] + .55, .04, .35, .5)
add(musicbox(83), S['floor'][0] + .8, .035, .4, .5)

# ── wyścig kropel: dwa opadające plumknięcia, meta = dzwoneczek
def slide(f0, f1, L, curve):
    x = tt(L); u = (x / L) ** curve; f = f0 + (f1 - f0) * u
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * (.6 + .4 * np.sin(2 * np.pi * 9 * x)) * np.minimum(1, x / .05) * np.minimum(1, (L - x) / .06)
add(slide(1500, 520, E['dropWin'] - E['race'], 2.2), E['race'], .035, .25, .3)       # „moja” – przyspiesza
add(slide(1200, 760, 1.3, .5), E['race'], .025, -.35, .3)                             # lewa – zwalnia
add(glock(88), E['dropWin'] + .01, .12, .25, .5)
add(glock(93), E['dropWin'] + .14, .08, .3, .55)

# ── pomysł: zegar już nie tyka; harfa w górę (A-dur) i lekki szelest kartonu
add(marimba(57, .8), E['notice'] + .02, .06, .1, .3)
for i, m in enumerate([57, 61, 64, 69, 73, 76, 81]):
    add(pluck(m, 1.6, 1.4), E['idea'] + i * .045, .085, -.3 + i * .1, .5)
add(glock(93, 2.0), E['idea'] + .34, .05, .3, .6)

# ── majsterkowanie: marimba + pizzicato basu (D → G → A), 4 uderzenia na scenę
BEAT = .325
MOT = {'b1': [74, 78, 81, 78], 'b2': [79, 83, 86, 83], 'b3': [81, 85, 88, 93]}
BAS = {'b1': [38, 45], 'b2': [43, 50], 'b3': [45, 52]}
for sc in ('b1', 'b2', 'b3'):
    a0 = S[sc][0] + .02
    for i, m in enumerate(MOT[sc]): add(marimba(m), a0 + i * BEAT, .12 - .015 * (i % 2), -.2 + .13 * i, .25)
    for i, m in enumerate(MOT[sc][:2]): add(marimba(m - 12, .6), a0 + (i * 2 + 1) * BEAT + BEAT / 2, .05, .2, .2)   # przednutki
    for j, m in enumerate(BAS[sc]): add(pluck(m, .7, .7), a0 + j * BEAT * 2, .2, -.05, .1)
# flamaster: dwa skrzypnięcia po kartonie
for a, L in ((E['drawA'], .38), (E['drawA'] + .44, .36)):
    x = tt(L); f = 2700 + 500 * np.sin(2 * np.pi * 7 * x) + rng.uniform(-150, 150)
    sq = (np.sin(2 * np.pi * np.cumsum(f) / SR) * .5 + bp(rng.standard_normal(len(x)), 2000, 6000)) * np.sin(np.pi * x / L) ** 1.5
    add(sq, a, .03, .15, .1)
# taśma, dziób (pyk kartonu + szelest papieru), kubki (plastikowe toki)
x = tt(.28); tape = bp(rng.standard_normal(len(x)), 900, 7000) * (np.linspace(.3, 1, len(x)) * np.exp(-np.maximum(0, x - .22) * 60)) * (1 + .5 * np.sin(2 * np.pi * 60 * x))
add(tape, E['cone'] - .3, .05, .3, .1)
add(knock(140, .2), E['cone'] + .02, .16, .3, .15)
x = tt(.3); add(hp(rng.standard_normal(len(x)), 3000) * np.exp(-x * 14), E['cone'] + .04, .025, .35, .1)
for k, at in enumerate((E['cups'], E['cups'] + .11)):
    x = tt(.08); tok = np.sin(2 * np.pi * (1050 + 160 * k) * x) * np.exp(-x * 70) + .3 * bp(rng.standard_normal(len(x)), 1500, 5000) * np.exp(-x * 120)
    add(tok, at + .02, .1, -.3, .15)
# durszlak: gwizd spadania i metaliczne „bęc” (nieharmoniczne alikwoty), potem drganie
add(slide(2200, 700, E['helmet'] - E['helmetDrop'], 1.0) * .6, E['helmetDrop'], .03, 0, .3)
x = tt(1.6); clonk = sum(a * np.sin(2 * np.pi * f * x) * np.exp(-x * d) for f, a, d in [(512, 1, 3.5), (1290, .6, 5), (2310, .4, 7), (3470, .25, 10), (4980, .15, 14)])
clonk *= 1 + .3 * np.sin(2 * np.pi * 7 * x) * np.exp(-x * 3)
add(clonk + .4 * hp(rng.standard_normal(len(x)), 2500) * np.exp(-x * 60), E['helmet'], .1, 0, .35)

# ── start: odliczanie, szum startu, dudnienie, kosmiczny pad i iskry
for at, f in ((E['count3'], 660), (E['count2'], 660), (E['count1'], 660)):
    x = tt(.16); add(np.sin(2 * np.pi * f * x) * np.minimum(1, x / .005) * np.exp(-np.maximum(0, x - .09) * 60), at, .11, 0, .2)
x = tt(.2); add(np.sin(2 * np.pi * 990 * x) * np.minimum(1, x / .005) * np.exp(-np.maximum(0, x - .12) * 40), E['liftoff'] - .02, .1, 0, .3)
pre = env_seg(E['count3'], E['liftoff'] + .1, 1.4, .05); rumble_pre = lp(rng.standard_normal(n), 120, 3) * pre
place(out, rumble_pre, 0, .1, 0)
L = 2.2; x = tt(L)
fc = 300 + 5200 * np.sin(np.pi * np.minimum(1, x / 1.4) / 2) ** 2
noise = rng.standard_normal(len(x)); whoosh = np.zeros(len(x)); blk = 1024
for i in range(0, len(x), blk): whoosh[i:i + blk] = lp(noise[i:i + blk], min(fc[i], 9000), 2)
whoosh *= np.minimum(1, x / .25) * np.exp(-np.maximum(0, x - .5) * 1.8)
add(whoosh, E['liftoff'], .14, -.1, .3)
x = tt(2.4); add(lp(rng.standard_normal(len(x)), 90, 3) * np.exp(-x * 1.5) * np.minimum(1, x / .05), E['liftoff'], .27, 0, .1)
# lot: cichy syk silników z kubków (modulowany)
fly = env_seg(E['liftoff'] + .1, S['end'][0] + .3, .4, .4)
place(out, bp(rng.standard_normal(n), 700, 2600) * (1 + .3 * np.sin(2 * np.pi * 3 * t)) * fly * .5, 0, .03, -.4)
# kosmiczny pad D-dur9 (sinusy z rozstrojem i powolnym tremolo), przycicha przy pukaniu
duck = 1 - .55 * env_seg(E['knock'] - .1, E['answer'] + .05, .12, .25)
padenv = env_seg(E['liftoff'] + .05, DUR, 1.2, 1.6) * duck
pad = np.zeros(n)
for m in (50, 57, 62, 66, 69, 76):
    for dt in (-.08, .08): pad += np.sin(2 * np.pi * mf(m) * (1 + dt / 100) * t + rng.uniform(0, 6)) * (.8 if m < 60 else .5)
pad = lp(pad, 2400) * (1 + .12 * np.sin(2 * np.pi * .7 * t)) * padenv / 6
place(out, pad, 0, .16, 0); place(send, pad, 0, .1, 0)
for at, m in ((14.5, 86), (14.95, 90), (15.3, 93), (16.0, 88), (17.1, 86), (17.7, 93)):
    add(glock(m, 1.4), at, .04, rng.uniform(-.6, .6), .7)

# ── „Obiad!”: dwa puknięcia w drzwi (po prawej, za kadrem); odpowiedź – motyw marimby wraca
add(lp(knock(165), 1400), E['knock'], .2, .6, .15)
add(lp(knock(158), 1400), E['knock'] + .16, .18, .6, .15)
for i, m in enumerate([74, 78, 81, 86]): add(marimba(m), E['answer'] + .05 + i * .14, .12, -.15 + .1 * i, .35)
add(glock(90, 2.2), E['answer'] + .62, .07, .2, .6)
add(pluck(38, 1.4, .7), E['answer'] + .05, .18, 0, .2)

# ── plansza końcowa: dwa dzwoneczki
add(glock(86, 2.2), S['end'][0] + .08, .1, 0, .6)
add(glock(93, 2.2), S['end'][0] + .26, .07, .1, .6)
# przejścia między miejscami: krótki, miękki „powiew”
for cu in TL['cuts']:
    x = tt(.35); add(bp(rng.standard_normal(len(x)), 500, 4000) * np.sin(np.pi * x / .35) ** 2, cu - .2, .014, 0, .1)

# ── pogłos (konwolucja z szumem) i mastering
k = int(2.0 * SR); x = np.arange(k) / SR
ir = np.stack([rng.standard_normal(k) * np.exp(-x * 2.8), rng.standard_normal(k) * np.exp(-x * 2.6)], 1); ir = lp(ir, 5500); ir /= np.sqrt((ir ** 2).sum(0))
nf = 1 << int(np.ceil(np.log2(n + k))); wet = np.zeros_like(send)
for ch in range(2): wet[:, ch] = np.fft.irfft(np.fft.rfft(send[:, ch], nf) * np.fft.rfft(ir[:, ch], nf), nf)[:n]
mix = hp(out + wet * .6, 30)
fk = int(.05 * SR); mix[:fk] *= np.linspace(0, 1, fk)[:, None] ** .5; fe = int(.4 * SR); mix[-fe:] *= np.linspace(1, 0, fe)[:, None]
mix = np.tanh(mix / np.abs(mix).max() * 1.15) / np.tanh(1.15) * .9
with wave.open('mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
print('mix.wav ok')
