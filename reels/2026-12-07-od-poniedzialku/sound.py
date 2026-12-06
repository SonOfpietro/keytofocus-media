"""Dźwięk do rolki „Od poniedziałku” – wszystko syntezowane (numpy/scipy), czasy z timeline.json.
Motyw „poniedziałku”: cztery rosnące nuty kalimby (E5 G5 A5 C6). Pon – jasno, z ptakami za oknem.
Wt – motyw urywa się na dźwięk telefonu. Śr 1:07 – ten sam motyw nisko, w molu, z opadającą końcówką.
Plansza – cztery dzwoneczki pod kartkami kalendarza. Kolejny pon – motyw pewnie, czajnik, klik klucza o półkę.
Śr 1:07 – kłódka, a na „Ty. W poniedziałek.” motyw wraca cicho jak pozytywka; potem kołdra i rozwiązanie akordu.
Pisze mix.wav."""
import json, wave
import numpy as np
from scipy.signal import butter, sosfilt

TL = json.load(open('timeline.json'))
SR, DUR = 48000, TL['duration']
S, E = TL['scenes'], TL['events']
n = int(SR * DUR); t = np.arange(n) / SR
rng = np.random.default_rng(7)
def lp(x, fc, o=2): return sosfilt(butter(o, fc, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, fc, o=2): return sosfilt(butter(o, fc, 'high', fs=SR, output='sos'), x, axis=0)
def bp(x, f1, f2, o=2): return sosfilt(butter(o, [f1, f2], 'band', fs=SR, output='sos'), x, axis=0)
def mf(m): return 440 * 2 ** ((m - 69) / 12)
def tt(d): return np.arange(int(d * SR)) / SR

out = np.zeros((n, 2)); send = np.zeros((n, 2))
def place(buf, sig, at, g, pan=0.0):
    i0 = int(at * SR); m = min(len(sig), n - i0)
    if m <= 0 or i0 < 0: return
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i0:i0 + m] += np.stack([sig[:m] * l, sig[:m] * r], 1) * 1.414 * g
def add(sig, at, g, pan=0.0, rev=.3):
    place(out, sig, at, g, pan); place(send, sig, at, g * rev, pan)

# ── instrumenty
def kalimba(m, dur=1.6, bright=1.0):
    x = tt(dur); f = mf(m)
    s = np.sin(2 * np.pi * f * x) * np.exp(-x * 3.2)
    s += .35 * bright * np.sin(2 * np.pi * f * 5.4 * x) * np.exp(-x * 22)   # metaliczny „tine”
    s += .18 * np.sin(2 * np.pi * f * 2 * x) * np.exp(-x * 6)
    s[:int(.004 * SR)] *= np.linspace(0, 1, int(.004 * SR))
    return s
def musicbox(m, dur=1.8):
    x = tt(dur); f = mf(m)
    s = np.sin(2 * np.pi * f * x) * np.exp(-x * 2.4) + .5 * np.sin(2 * np.pi * f * 4.02 * x) * np.exp(-x * 9) + .2 * np.sin(2 * np.pi * f * 6.8 * x) * np.exp(-x * 16)
    s[:int(.002 * SR)] *= np.linspace(0, 1, int(.002 * SR))
    return s
def bell(m, dur=2.4):
    x = tt(dur); f = mf(m); idx = 2.2 * np.exp(-x * 3)
    s = np.sin(2 * np.pi * f * x + idx * np.sin(2 * np.pi * f * 3.5 * x)) * np.exp(-x * 1.6)
    s[:int(.003 * SR)] *= np.linspace(0, 1, int(.003 * SR))
    return s
def softpluck(m, dur=1.8):   # niska, miękka nuta (środa)
    x = tt(dur); f = mf(m)
    s = (np.sin(2 * np.pi * f * x) + .3 * np.sin(2 * np.pi * 2 * f * x) * np.exp(-x * 4)) * np.exp(-x * 2.2)
    s[:int(.012 * SR)] *= np.linspace(0, 1, int(.012 * SR))
    return lp(s, 1400)

# ── podkład: miękki pad, akord na scenę, łagodne przejścia
CHORDS = [
    (0.0, 3.2, [48, 55, 64, 71, 74], 1500, .9),      # pon: Cmaj9
    (3.2, 5.7, [45, 52, 60, 67, 71], 1100, .8),      # wt: Am9
    (5.7, 8.4, [41, 48, 56, 67], 600, .75),          # śr 1:07: Fm(add9), ciemno
    (8.4, 12.0, [41, 48, 57, 64, 67], 1300, .85),    # plansza: Fmaj9
    (12.0, 15.0, [48, 55, 64, 71, 74], 1800, .9),    # kolejny pon: Cmaj9, jaśniej
    (15.0, 17.1, [41, 48, 56, 67], 600, .7),         # śr 1:07
    (17.1, 18.3, [49, 56, 60, 65], 800, .7),         # Dbmaj7 – krzywy uśmiech
    (18.3, 21.9, [48, 55, 64, 67, 74], 1000, .75),   # rozwiązanie: C
]
pad = np.zeros(n)
for a0, a1, notes, fc, g in CHORDS:
    i0, i1 = int(max(0, a0 - .25) * SR), int(min(DUR, a1 + .25) * SR)
    x = np.arange(i1 - i0) / SR; L = x[-1]
    env = np.minimum(1, x / .45) * np.minimum(1, (L - x) / .4)
    s = np.zeros(len(x))
    for m in notes:
        for dt in (-.07, .07):
            ph = rng.uniform(0, 1)
            s += (2 * ((mf(m) * (1 + dt / 100) * x + ph) % 1) - 1) * .5
    pad[i0:i1] += lp(s, fc, 2) * env * g / len(notes)
pad = lp(pad, 2500)
lfo = 1 + .08 * np.sin(2 * np.pi * .23 * t)
place(out, pad * lfo, 0, .32, 0); place(send, pad * lfo, 0, .14, 0)

# ── motyw „poniedziałku”
MOTIF = [76, 79, 81, 84]
for i, m in enumerate(MOTIF):                     # pon 7:30 – jasno
    add(kalimba(m), .25 + i * .3, .34 - .02 * i, -.2 + .13 * i, .35)
add(kalimba(88, 2.2), .25 + 4 * .3 + .2, .16, .25, .5)
for i, m in enumerate(MOTIF[:2]):                 # wt – zaczyna się i urywa
    add(kalimba(m, bright=.7), S['tue'][0] + .2 + i * .36, .24, -.1 + .1 * i, .35)
for i, m in enumerate([60, 63, 65, 63]):          # śr 1:07 – nisko, w molu, końcówka opada
    add(softpluck(m, 2.2), S['wed'][0] + .25 + i * .5, .2, -.1 + .07 * i, .45)
for i, m in enumerate(MOTIF + [86]):              # kolejny pon – pewnie, z dodatkową nutą
    add(kalimba(m), S['kitchen'][0] + .15 + i * .26, .32 - .015 * i, -.2 + .1 * i, .35)
for i, m in enumerate(MOTIF):                     # „Ty. W poniedziałek.” – pozytywka, cicho
    add(musicbox(m + 12, 2.0), E['punch'] + .05 + i * .34, .14, .15, .55)

# ── plansza: cztery dzwoneczki pod kartkami kalendarza
for tc, m in zip(E['cards'], [72, 76, 79, 84]):
    add(bell(m), tc, .2, -.3 + .2 * E['cards'].index(tc), .5)
# miękkie „podniesienie” przy wejściu planszy
x = tt(1.2); sw = bp(rng.standard_normal(len(x)), 300, 3000) * np.sin(np.pi * x / x[-1]) ** 2
add(sw, S['name'][0] - .5, .05, 0, .6)

# ── efekty
def click(L, f, tau, noise=.6):
    x = tt(L); return np.sin(2 * np.pi * f * x) * np.exp(-x / tau) + noise * bp(rng.standard_normal(len(x)), 1500, 7000) * np.exp(-x / (tau * .6))
def chirp(at, g, pan):
    for k in range(rng.integers(2, 4)):
        L = .07 + rng.uniform(0, .05); x = tt(L)
        f0, f1 = rng.uniform(3200, 4200), rng.uniform(4400, 5600)
        f = f0 + (f1 - f0) * (x / L) ** .7
        s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * x / L) ** 2
        add(s, at + k * (L + .04), g, pan, .4)
for at, pan in [(.6, -.6), (1.5, -.5), (2.4, -.65)]: chirp(at, .05, pan)
for at, pan in [(12.3, -.6), (13.4, -.55)]: chirp(at, .045, pan)
# wtorek: klawiatura, potem telefon w dłoni
ts = S['tue'][0] + .05
while ts < E['tuePhone'] - .15:
    add(click(.03, 2400, .004), ts, .06, .3, .1); ts += rng.uniform(.07, .16)
x = tt(.35); blip = (np.sin(2 * np.pi * 1320 * x) * np.exp(-x * 14) + .6 * np.sin(2 * np.pi * 1760 * x) * np.exp(-x * 18) * (x > .09))
add(blip, E['tuePhone'] - .12, .09, .05, .3)
# przewijanie (miękkie tyknięcia)
for sc in TL['scrolls']:
    g = .05 if sc < S['wed'][0] else .035
    add(click(.04, 1400, .006, .3), sc, g, 0, .15)
# noc: cichy szum pokoju i lodówki
for a0, a1 in [S['wed'], (S['wed2'][0], S['end'][0] + .3)]:
    i0, i1 = int(a0 * SR), int(min(DUR, a1) * SR); x = np.arange(i1 - i0) / SR
    env = np.minimum(1, x / .3) * np.minimum(1, (x[-1] - x) / .3)
    hum = (np.sin(2 * np.pi * 50 * x) * .6 + np.sin(2 * np.pi * 100 * x) * .25) * .5 + lp(rng.standard_normal(len(x)), 400) * .8
    place(out, hum * env, a0, .035, 0)
# kuchnia: czajnik szumi coraz głośniej
i0, i1 = int(S['kitchen'][0] * SR), int(S['kitchen'][1] * SR); x = np.arange(i1 - i0) / SR
kett = bp(rng.standard_normal(len(x)), 3000, 8000) * (.3 + .7 * x / x[-1]) * np.minimum(1, (x[-1] - x) / .3)
place(out, kett, S['kitchen'][0], .018, .45)
# klucz: brzęk kółka w dłoni + stuk o półkę
def jingle(at, g):
    for k in range(3):
        x = tt(.22); s = np.zeros(len(x))
        for f in rng.uniform(2800, 7600, 5): s += np.sin(2 * np.pi * f * x + rng.uniform(0, 6)) * np.exp(-x / rng.uniform(.03, .08))
        add(s / 5, at + k * rng.uniform(.02, .04), g * (1 - .2 * k), .3, .35)
jingle(E['keyUp'] - .05, .05)
add(click(.08, 900, .012, .8), E['keyPlace'], .16, .35, .25)
jingle(E['keyPlace'] + .01, .07)
# środa: dotknięcie ekranu, kłódka
add(click(.03, 1800, .004, .2), E['tap'], .07, 0, .1)
x = tt(.3); thock = np.sin(2 * np.pi * 150 * x) * np.exp(-x * 26) + .5 * lp(rng.standard_normal(len(x)), 900) * np.exp(-x * 60)
add(thock, E['lock'], .22, 0, .2)
x = tt(.9); qq = np.sin(2 * np.pi * np.cumsum(mf(55) + 40 * (x / x[-1])) / SR) * np.exp(-x * 3) * np.minimum(1, x / .03)
add(lp(qq, 1200), E['lock'] + .2, .1, 0, .4)                 # pytające „hm?”
# kołdra: odłożenie telefonu i wtulenie się
def rustle(at, L, g, pan):
    x = tt(L); s = bp(rng.standard_normal(len(x)), 500, 3500) * np.sin(np.pi * x / L) ** 1.5 * (.7 + .3 * np.sin(2 * np.pi * 9 * x))
    add(s, at, g, pan, .2)
rustle(E['punch'], .45, .05, .1)
rustle(E['sleep'], .8, .06, -.05)
# plansza końcowa – miękki dzwoneczek
add(bell(84, 2.2), S['end'][0] + .1, .12, 0, .6)
add(bell(79, 2.2), S['end'][0] + .28, .08, .1, .6)
# sub pod zmianami scen
for c in TL['cues']:
    x = tt(1.2); add(np.sin(2 * np.pi * 50 * x) * np.sin(np.pi * x / 1.2) ** 2, c - .5, .07, 0, .05)

# ── pogłos (konwolucja z szumem) i mastering
k = int(2.4 * SR); x = np.arange(k) / SR
ir = np.stack([rng.standard_normal(k) * np.exp(-x * 2.4), rng.standard_normal(k) * np.exp(-x * 2.3)], 1); ir = lp(ir, 5200); ir /= np.sqrt((ir ** 2).sum(0))
nf = 1 << int(np.ceil(np.log2(n + k))); wet = np.zeros_like(send)
for ch in range(2): wet[:, ch] = np.fft.irfft(np.fft.rfft(send[:, ch], nf) * np.fft.rfft(ir[:, ch], nf), nf)[:n]
mix = hp(out + wet * .7, 35)
fk = int(.08 * SR); mix[:fk] *= np.linspace(0, 1, fk)[:, None] ** .5; fe = int(.45 * SR); mix[-fe:] *= np.linspace(1, 0, fe)[:, None]
mix = np.tanh(mix / np.abs(mix).max() * 1.15) / np.tanh(1.15) * .9
with wave.open('mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
print('mix.wav ok')
