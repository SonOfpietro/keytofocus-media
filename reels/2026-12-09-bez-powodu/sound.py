"""Dźwięk do rolki „Bez powodu” – wszystko syntezowane (numpy/scipy), czasy z timeline.json.
18:00 – cichy przedpokój, brzęk breloka i satysfakcjonujący klik haczyka (dwa miękkie dzwoneczki).
18:01 – stuknięcie w ekran, kłódka, telefon odłożony na biurko.
Kwiatki/naczynia/szafa – nowy motyw „porządków”: staccato drewnianych dęciaków (nieparzyste harmoniczne),
fagotowy bas i szelest; każda czynność o stopień wyżej (G → C → D) + odgłosy: woda, skrzypiący talerz, wieszak.
18:40 – motyw urywa się w pół taktu, zostaje tykanie zegara.
18:41 – polski sygnał oczekiwania 425 Hz, odebranie, stłumiony „głos” mamy w słuchawce (pytająca intonacja),
potem ciepły akord wibrafonu i plansza końcowa. Pisze mix.wav."""
import json, wave
import numpy as np
from scipy.signal import butter, sosfilt

TL = json.load(open('timeline.json'))
SR, DUR = 48000, TL['duration']
S, E = TL['scenes'], TL['events']
n = int(SR * DUR); t = np.arange(n) / SR
rng = np.random.default_rng(1209)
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
def add(sig, at, g, pan=0.0, rev=.25):
    place(out, sig, at, g, pan); place(send, sig, at, g * rev, pan)

# ── instrumenty
def reed(m, dur=.16, bright=1.0):          # staccato „drewniany dęciak”: nieparzyste harmoniczne
    x = tt(dur + .08); f = mf(m)
    env = np.minimum(1, x / .014) * np.exp(-np.maximum(0, x - dur * .55) * 26)
    s = sum(a * np.sin(2 * np.pi * f * h * x + .3 * h) for h, a in [(1, 1), (3, .42 * bright), (5, .2 * bright), (7, .09 * bright)])
    vib = 1 + .004 * np.sin(2 * np.pi * 5.5 * x)
    return lp(s * env * vib, 3200)
def bassoon(m, dur=.22):
    x = tt(dur + .1); f = mf(m)
    env = np.minimum(1, x / .02) * np.exp(-np.maximum(0, x - dur * .5) * 18)
    s = sum(a * np.sin(2 * np.pi * f * h * x) for h, a in [(1, 1), (2, .55), (3, .35), (4, .18)])
    return lp(s * env, 1100)
def vibe(m, dur=2.6):                      # wibrafon: miękki atak, tremolo
    x = tt(dur); f = mf(m)
    s = (np.sin(2 * np.pi * f * x) + .25 * np.sin(2 * np.pi * f * 4 * x) * np.exp(-x * 6)) * np.exp(-x * 1.3)
    s *= 1 + .22 * np.sin(2 * np.pi * 5.2 * x)
    s[:int(.004 * SR)] *= np.linspace(0, 1, int(.004 * SR))
    return s
def chime(m, dur=1.8):
    x = tt(dur); f = mf(m); idx = 1.6 * np.exp(-x * 4)
    s = np.sin(2 * np.pi * f * x + idx * np.sin(2 * np.pi * f * 2.76 * x)) * np.exp(-x * 2.2)
    s[:int(.002 * SR)] *= np.linspace(0, 1, int(.002 * SR))
    return s
def click(L, f, tau, noise=.6, lo=1500, hi=7000):
    x = tt(L); return np.sin(2 * np.pi * f * x) * np.exp(-x / tau) + noise * bp(rng.standard_normal(len(x)), lo, hi) * np.exp(-x / (tau * .6))
def jingle(at, g, pan=.25, k=3):
    for j in range(k):
        x = tt(.24); s = np.zeros(len(x))
        for f in rng.uniform(2600, 7800, 6): s += np.sin(2 * np.pi * f * x + rng.uniform(0, 6)) * np.exp(-x / rng.uniform(.03, .09))
        add(s / 6, at + j * rng.uniform(.02, .045), g * (1 - .2 * j), pan, .3)

# ── tło: cichy szum mieszkania (różny na scenę) + miękki pad pod 18:00/18:01 i pod rozmową
def roomtone(a0, a1, fc, g):
    i0, i1 = int(a0 * SR), int(min(DUR, a1) * SR); x = np.arange(i1 - i0) / SR
    env = np.minimum(1, x / .15) * np.minimum(1, (x[-1] - x) / .15)
    place(out, lp(rng.standard_normal(len(x)), fc) * env, a0, g, 0)
roomtone(0, S['lock'][1], 500, .05)
roomtone(S['clock'][0], S['end'][0] + .4, 420, .045)

def pad(a0, a1, notes, fc, g):
    i0, i1 = int(max(0, a0) * SR), int(min(DUR, a1) * SR)
    x = np.arange(i1 - i0) / SR; L = x[-1]
    env = np.minimum(1, x / .5) * np.minimum(1, (L - x) / .5)
    s = np.zeros(len(x))
    for m in notes:
        for dt in (-.06, .06):
            s += (2 * ((mf(m) * (1 + dt / 100) * x + rng.uniform(0, 1)) % 1) - 1) * .5
    s = lp(s, fc, 2) * env / len(notes)
    place(out, s, a0, g, 0); place(send, s, a0, g * .4, 0)
pad(0.0, S['lock'][1] + .2, [55, 62, 66, 69, 74], 1300, .34)      # Gmaj9 – spokojny wieczór
pad(S['clock'][0] + .1, S['call'][0] + .2, [52, 59, 62, 67], 700, .16)   # Em7 – zawieszenie przy zegarze
pad(E['reply'] - .1, S['end'][0] + 1.9, [55, 59, 62, 66, 69], 1500, .24)  # Gmaj9 – ciepło po „tak tylko dzwonię”

# ── 18:00: brelok w dłoni, uniesienie, klik o haczyk + dwa dzwoneczki satysfakcji
jingle(.12, .025, .2, 2)
jingle(E['keyUp'] - .05, .045)
add(click(.07, 1150, .008, .9, 2500, 9000), E['keyPlace'], .2, .3, .2)    # metaliczny „klik”
jingle(E['keyPlace'] + .015, .06, .3)
add(chime(83), E['keyPlace'] + .08, .13, .2, .5)                          # B5
add(chime(88), E['keyPlace'] + .26, .1, .25, .55)                         # E6

# ── 18:01: stuknięcie w ekran, kłódka, telefon odłożony na blat
add(click(.03, 1900, .004, .25), E['tap'], .08, 0, .1)
x = tt(.28); thock = np.sin(2 * np.pi * 160 * x) * np.exp(-x * 24) + .5 * lp(rng.standard_normal(len(x)), 900) * np.exp(-x * 55)
add(thock, E['lock'], .22, 0, .2)
x = tt(.2); knock = np.sin(2 * np.pi * 210 * x) * np.exp(-x * 40) + .6 * bp(rng.standard_normal(len(x)), 300, 2500) * np.exp(-x * 70)
add(knock, E['putDown'] + .22, .18, .25, .15)

# ── motyw porządków (kwiatki → naczynia → szafa), szesnastki co 0,15 s
STEP = .15
ARP = {0: [67, 71, 74, 79, 74, 71], 1: [72, 76, 79, 84, 79, 76], 2: [74, 78, 81, 86, 81, 78]}   # G, C, D
BASS = {0: [43, 50], 1: [48, 55], 2: [50, 57]}
for k, key in enumerate(['m1', 'm2', 'm3']):
    a0 = S[key][0]
    for i, m in enumerate(ARP[k]):
        if k == 2 and i == 5: continue                                   # urywa się przed końcem – zegar przejmuje
        add(reed(m, .12, .9 + .1 * k), a0 + .02 + i * STEP, .1 - .008 * (i % 2), -.15 + .06 * i, .2)
    for j, m in enumerate(BASS[k]):
        add(bassoon(m), a0 + .02 + j * STEP * 3, .15, -.05, .1)
    for i in range(6):                                                    # szelest (ósemki)
        x = tt(.06); sh = hp(rng.standard_normal(len(x)), 5000) * np.exp(-x * 60)
        add(sh, a0 + .02 + i * STEP + .075, .03 if i % 2 else .045, .3, .05)
# odgłosy czynności
i0 = int(E['water'] * SR); L = S['m1'][1] - E['water'] - .02; x = tt(L)
water = bp(rng.standard_normal(len(x)), 900, 5000) * (.6 + .4 * np.sin(2 * np.pi * 13 * x) ** 2) * np.minimum(1, x / .08) * np.minimum(1, (L - x) / .1)
add(water, E['water'], .045, .35, .2)
for k in range(5):                                                         # krople/bąbelki
    x = tt(.06); f0 = rng.uniform(900, 1500); bub = np.sin(2 * np.pi * np.cumsum(f0 + 2400 * x / .06) / SR) * np.exp(-x * 60)
    add(bub, E['water'] + .12 + k * .13, .03, .35, .2)
for at in (E['plate'] + .05, E['plate'] + .3):                            # skrzypienie czystego talerza
    x = tt(.13); f = 1700 + 500 * np.sin(np.pi * x / .13); sq = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * x / .13) ** 2
    add(lp(sq, 4000), at, .05, -.05, .15)
add(chime(96, 1.0), E['sparkle'] + .02, .05, .2, .5)                       # „ting” połysku
add(click(.05, 2600, .006, .4, 2000, 8000), E['plate'] + .5, .06, .4, .2)  # talerz na suszarce
add(click(.05, 700, .01, .8, 800, 4000), E['hanger'], .06, .2, .15)        # wieszak zdjęty z ręki
add(click(.06, 1500, .008, .9, 2500, 9000), E['hangerClick'], .12, .25, .2)  # metalowy klik o drążek
add(chime(98, 1.0), E['hangerClick'] + .03, .045, .25, .5)

# ── 18:40: tik-tak zegara (sucho)
for i, tk in enumerate(TL['ticks']):
    add(click(.04, 2300 if i % 2 == 0 else 1900, .005, .5, 1500, 6000), tk, .12, .35, .05)

# ── 18:41: sygnał 425 Hz, odebranie, stłumiony głos mamy w słuchawce
add(click(.03, 1600, .004, .2), E['dial'] + .02, .05, .15, .1)
x = tt(E['pickup'] - E['ring'] - .06); ring = np.sin(2 * np.pi * 425 * x) * np.minimum(1, x / .01) * np.minimum(1, (x[-1] - x) / .01)
add(bp(ring, 300, 3400), E['ring'], .11, .3, .05)
add(click(.04, 900, .006, .5, 600, 3400), E['pickup'], .1, .3, .05)
def syllable(L, f0a, f0b, F1, F2, g=1.0):
    x = tt(L); f0 = np.linspace(f0a, f0b, len(x))
    src = 2 * ((np.cumsum(f0) / SR) % 1) - 1
    s = bp(src, F1 * .8, F1 * 1.25) + .6 * bp(src, F2 * .85, F2 * 1.15) + .05 * rng.standard_normal(len(x))
    return s * np.sin(np.pi * np.minimum(1, x / L)) ** .8 * g
# „Dzie-cko, co się sta-ło?!” – rytm i pytająca intonacja, bez słów
SYL = [(0, .11, 250, 270, 350, 2200), (.12, .1, 260, 230, 500, 900), (.32, .09, 240, 250, 520, 950),
       (.42, .1, 250, 260, 420, 2000), (.54, .1, 255, 270, 750, 1250), (.66, .2, 280, 360, 520, 950)]
voice = np.zeros(int(1.0 * SR))
for at, L, a, b, F1, F2 in SYL:
    s = syllable(L, a, b, F1, F2, 1.15 if at > .6 else 1.0); i0 = int(at * SR); voice[i0:i0 + len(s)] += s
voice = bp(np.tanh(voice * 2.2), 380, 3000, 3)                         # głośniczek telefonu
add(voice / np.abs(voice).max(), E['mom'] + .02, .16, .3, .08)
# ciepłe rozwiązanie: wibrafon G-dur, powoli
for i, m in enumerate([67, 71, 74, 79]):
    add(vibe(m), E['reply'] + .05 + i * .22, .13 - .015 * i, -.2 + .13 * i, .4)
# plansza końcowa – dzwoneczek
add(chime(91, 2.0), S['end'][0] + .08, .1, 0, .6)
add(chime(86, 2.0), S['end'][0] + .26, .07, .1, .6)
# miękki sub pod zmianami miejsc
for c in TL['cues']:
    x = tt(.9); add(np.sin(2 * np.pi * 52 * x) * np.sin(np.pi * x / .9) ** 2, c - .4, .05, 0, .02)

# ── pogłos (konwolucja z szumem) i mastering
k = int(1.8 * SR); x = np.arange(k) / SR
ir = np.stack([rng.standard_normal(k) * np.exp(-x * 3.2), rng.standard_normal(k) * np.exp(-x * 3.0)], 1); ir = lp(ir, 5000); ir /= np.sqrt((ir ** 2).sum(0))
nf = 1 << int(np.ceil(np.log2(n + k))); wet = np.zeros_like(send)
for ch in range(2): wet[:, ch] = np.fft.irfft(np.fft.rfft(send[:, ch], nf) * np.fft.rfft(ir[:, ch], nf), nf)[:n]
mix = hp(out + wet * .65, 35)
fk = int(.06 * SR); mix[:fk] *= np.linspace(0, 1, fk)[:, None] ** .5; fe = int(.4 * SR); mix[-fe:] *= np.linspace(1, 0, fe)[:, None]
mix = np.tanh(mix / np.abs(mix).max() * 1.15) / np.tanh(1.15) * .9
with wave.open('mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
print('mix.wav ok')
