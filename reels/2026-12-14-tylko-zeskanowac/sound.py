"""Dźwięk do rolki „Miałem ją tylko zeskanować” – wszystko syntezowane (numpy/scipy), czasy z timeline.json.
Nowy motyw: ciepłe elektryczne pianino (synteza FM, F-dur) i kuchnia jako rytm.
Kanapa: cichy szum mieszkania, przesuwanie palcem po ekranie, miękkie „pyk” przy każdej zapisanej rolce,
leniwe Fmaj7 → Dm7. Burczenie w brzuchu (niska, falująca fala) – muzyka przycicha.
Telefon: stuknięcie w ikonę, głuche „tunk” blokady i dwa opadające dźwięki pianina („nie tędy”).
Książka: dwa kroki, błysk kodu (dwa dzwoneczki), zsunięcie z półki, łup, szelest otwierania, przewracana strona;
uśmiech – arpeggio w górę, lekki szejker; zza kadru zaczyna się krojenie (cztery stuknięcia noża).
20:40: bulgotanie zupy, brzęk łyżki o miskę, kadencja B♭maj7 → C → F i melodia puenty. Pisze mix.wav."""
import json, wave
import numpy as np
from scipy.signal import butter, sosfilt

TL = json.load(open('timeline.json'))
SR, DUR = 48000, TL['duration']
S, E = TL['scenes'], TL['events']
n = int(SR * DUR); t = np.arange(n) / SR
rng = np.random.default_rng(1412)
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
def ep(m, dur=2.2, vel=1.0):                 # elektryczne pianino: FM 1:1 z gasnącym indeksem + krótki „ząbek” (alikwot 14×)
    x = tt(dur); f = mf(m); idx = (1.5 * vel) * np.exp(-x * 3.2) + .25
    s = np.sin(2 * np.pi * f * x + idx * np.sin(2 * np.pi * f * x)) * np.exp(-x * 1.5)
    s += .1 * vel * np.sin(2 * np.pi * f * 14.0 * x) * np.exp(-x * 30)
    s *= 1 + .06 * np.sin(2 * np.pi * 4.6 * x)
    a = int(.004 * SR); s[:a] *= np.linspace(0, 1, a); s[-int(.08 * SR):] *= np.linspace(1, 0, int(.08 * SR)); return s
def chord(ms, at, g, spread=.022, dur=2.4, pan0=-.3):
    for i, m in enumerate(ms): add(ep(m, dur, .8), at + i * spread, g, pan0 + .6 * i / max(1, len(ms) - 1), .35)
def bell(m, dur=1.8):
    x = tt(dur); f = mf(m); idx = 1.0 * np.exp(-x * 5)
    s = np.sin(2 * np.pi * f * x + idx * np.sin(2 * np.pi * f * 3.5 * x)) * np.exp(-x * 2.8)
    s[:int(.002 * SR)] *= np.linspace(0, 1, int(.002 * SR)); return s
def thud(f0=110, dur=.25, bright=900):
    x = tt(dur); return np.sin(2 * np.pi * f0 * x * (1 - .25 * x / dur)) * np.exp(-x * 26) + .5 * lp(rng.standard_normal(len(x)), bright) * np.exp(-x * 45)

# ── tło mieszkania: cichy szum i lodówka (50/100 Hz), przez całą historię
room = lp(rng.standard_normal(n), 700) * .6 + .5 * np.sin(2 * np.pi * 50 * t) + .25 * np.sin(2 * np.pi * 100 * t + 1)
place(out, room * env_seg(0, S['end'][0] + .2, .05, .5), 0, .012, 0)

# ── 1. kanapa: przewijanie, zapisane rolki, leniwe akordy; burczenie w brzuchu
for at in (.12, .62, 1.18, 1.52):
    x = tt(.16); sw = bp(rng.standard_normal(len(x)), 1800, 7000) * np.sin(np.pi * x / .16) ** 2
    add(sw, at, .02, .15, .05)
for at in (E['save1'], E['save2'], E['save3']):
    add(bell(91, .7) * .8, at + .04, .045, .35, .4); add(bell(96, .5) * .3, at + .04, .045, .35, .4)
musduck = 1 - .6 * env_seg(E['growl'] - .05, E['growl'] + .8, .06, .3)
chord([53, 57, 60, 64], .04, .075, dur=2.0)          # Fmaj7
chord([50, 57, 60, 65], 1.25, .065, dur=1.8)         # Dm7
add(ep(76, 1.2, .6), .62, .05, .25, .4)              # E5
add(ep(72, 1.3, .6), 1.02, .045, .2, .4)             # C5
# burczenie: niska fala z wibrato i szumem, dwa „zwoje”
L = .75; x = tt(L)
fz = 92 + 38 * np.sin(2 * np.pi * 2.2 * x) * np.exp(-x * 1.2) + 20 * x
growl = np.sin(2 * np.pi * np.cumsum(fz) / SR) * (1 + .7 * np.sin(2 * np.pi * 11 * x)) + .6 * lp(rng.standard_normal(len(x)), 300)
growl *= np.sin(np.pi * np.minimum(1, x / L)) ** 1.2

# ── 2. telefon: stuknięcie, blokada („tunk”), dwa opadające dźwięki
x = tt(.05); add(np.sin(2 * np.pi * 2200 * x) * np.exp(-x * 180) + .4 * hp(rng.standard_normal(len(x)), 3000) * np.exp(-x * 250), E['tap'], .06, .1, .05)
add(thud(96, .35, 700), E['lock'], .2, 0, .25)
x = tt(.12); add(bp(rng.standard_normal(len(x)), 1500, 5000) * np.exp(-x * 60), E['lock'] + .01, .03, 0, .2)   # zatrzask
add(ep(72, 1.4, .7), E['lock'] + .14, .07, -.1, .45)  # C5
add(ep(69, 1.8, .7), E['lock'] + .42, .065, .1, .5)   # A4
chord([43, 58, 62, 65], E['lock'] + .9, .045, spread=.04, dur=2.4)   # Gm7 – czekanie

# ── 3. książka: kroki, błysk kodu, zsunięcie, łup, otwarcie, strona; uśmiech
for at in (E['step1'], E['step2']): add(thud(70, .2, 400), at, .13, -.1, .1)
add(bell(84, 1.4), S['book'][0] + .3, .05, .35, .6)
add(bell(91, 1.2), S['book'][0] + .48, .035, .4, .6)
x = tt(.22); add(bp(rng.standard_normal(len(x)), 600, 3500) * np.linspace(.4, 1, len(x)) * np.exp(-np.maximum(0, x - .17) * 60), E['slide'], .06, .3, .1)
add(thud(130, .25, 1200), E['take'], .13, .1, .15)
x = tt(.3); add(lp(rng.standard_normal(len(x)), 900) * np.sin(np.pi * x / .3) ** 1.5, E['open'], .07, 0, .15)   # „fff” otwierania
L = .42; x = tt(L); fl = bp(rng.standard_normal(len(x)), 2000, 8000) * (np.sin(np.pi * x / L) ** 2) * (1 + .6 * np.sin(2 * np.pi * 26 * x))
add(fl, E['flip'], .05, .15, .15)
chord([53, 57, 60, 64], E['textB'], .06, spread=.03, dur=2.0)
for i, m in enumerate([72, 77, 81, 84]): add(ep(m, 1.6, .9), E['smile'] + i * .09, .07, -.25 + .17 * i, .45)
# szejker (ósemki) od uśmiechu do końca historii
for i, at in enumerate(np.arange(E['smile'] + .02, S['end'][0] - .1, .25)):
    x = tt(.07); sh = hp(rng.standard_normal(len(x)), 5000) * np.exp(-x * (60 if i % 2 else 90))
    add(sh, at, .018 if i % 2 else .026, .4, .05)
# krojenie zza kadru: cztery stuknięcia noża o deskę
for i, at in enumerate((7.75, 8.0, 8.25, 8.375)):
    x = tt(.09); ch = np.sin(2 * np.pi * (210 - 12 * i) * x) * np.exp(-x * 50) + .8 * bp(rng.standard_normal(len(x)), 900, 5000) * np.exp(-x * 90)
    add(ch, at, .07 + .01 * (i == 3), -.35, .1)

# ── 4. 20:40: bulgotanie, brzęk łyżki, kadencja i puenta
for i in range(40):
    at = rng.uniform(S['cook'][0], S['end'][0] - .2); x = tt(.07); f = rng.uniform(140, 320)
    add(np.sin(2 * np.pi * f * x * (1 + 2 * x)) * np.exp(-x * 60), at, .025 * rng.uniform(.5, 1), rng.uniform(-.3, .3), .2)
x = tt(.8)
clink = sum(a * np.sin(2 * np.pi * f * x) * np.exp(-x * d) for f, a, d in [(2630, 1, 9), (4120, .6, 12), (6310, .35, 16), (8800, .15, 22)])
add(clink, E['clink'], .06, .1, .45)
chord([46, 58, 62, 65, 69], S['cook'][0] + .02, .06, spread=.03, dur=2.2)   # B♭maj7
chord([48, 60, 64, 67], E['punchB'] - .02, .06, spread=.03, dur=1.2)       # C
chord([41, 53, 57, 60, 65], E['punchB'] + .58, .07, spread=.03, dur=2.6)   # F
for at, m in ((E['punchB'] + .02, 81), (E['punchB'] + .25, 79), (E['punchB'] + .52, 77), (E['punchB'] + 1.1, 84)):
    add(ep(m, 1.6, .9), at, .075, .2, .45)

# ── plansza końcowa: dwa dzwoneczki i wysokie Fmaj7
add(bell(84, 2.0), S['end'][0] + .08, .08, 0, .6)
add(bell(89, 2.0), S['end'][0] + .26, .06, .1, .6)
chord([65, 69, 72, 76], S['end'][0] + .1, .04, spread=.05, dur=2.1, pan0=-.2)
# przejścia między miejscami: krótki, miękki „powiew”
for cu in TL['cuts']:
    x = tt(.35); add(bp(rng.standard_normal(len(x)), 500, 4000) * np.sin(np.pi * x / .35) ** 2, cu - .2, .014, 0, .1)

# ── przy burczeniu reszta przycicha, potem samo burczenie
out *= musduck[:, None] ** .5; send *= musduck[:, None] ** .5
add(lp(growl, 600), E['growl'], .16, 0, .1)

# ── pogłos (konwolucja z szumem) i mastering
k = int(1.8 * SR); x = np.arange(k) / SR
ir = np.stack([rng.standard_normal(k) * np.exp(-x * 3.0), rng.standard_normal(k) * np.exp(-x * 2.8)], 1); ir = lp(ir, 5000); ir /= np.sqrt((ir ** 2).sum(0))
nf = 1 << int(np.ceil(np.log2(n + k))); wet = np.zeros_like(send)
for ch in range(2): wet[:, ch] = np.fft.irfft(np.fft.rfft(send[:, ch], nf) * np.fft.rfft(ir[:, ch], nf), nf)[:n]
mix = hp(out + wet * .6, 30)
fk = int(.05 * SR); mix[:fk] *= np.linspace(0, 1, fk)[:, None] ** .5; fe = int(.4 * SR); mix[-fe:] *= np.linspace(1, 0, fe)[:, None]
mix = np.tanh(mix / np.abs(mix).max() * 1.15) / np.tanh(1.15) * .9
with wave.open('mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
print('mix.wav ok')
