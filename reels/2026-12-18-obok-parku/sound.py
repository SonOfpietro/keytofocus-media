"""Dźwięk do rolki „Obok parku” – wszystko syntezowane (numpy/scipy), czasy z timeline.json.
Nowy motyw: spacer. Kontrabas pizzicato idzie „krokiem” (walking bass w B-dur) dokładnie w rytmie kroków
postaci (co 0,32 s), a każdy krok na dworze to skrzypnięcie śniegu. Nad tym czelesta (FM, jasne dzwonki).
Wieczór: cichy szum mieszkania, wiatr za szybą, leniwe B♭maj7 czelestą; sięgnięcie po telefon – „tuk”.
Blokada: głuche „bum”, zatrzask, dwie opadające nuty (F → D) i plama g-moll.
Przedpokój: kroki po podłodze, brzęk klucza na haczyku, „pomysł” (F → B♭ w górę), klamka, drzwi i powiew zimy.
Na dworze i w parku: kroki w śniegu + walking bass, melodia czelesty; dzień 7: drobne kroki psa, adresówka,
krótkie „hau”, zdziwienie → uśmiech; dzień 14: podskoki psa (adresówka na każdy skok), melodia oktawę wyżej.
Puenta: muzyka cichnie, pies czeka (stukanie ogona o śnieg); drzwi – ciepły akord E♭maj7 → F → B♭.
Plansza końcowa: dwa dzwonki i B♭maj9.
Pisze mix.wav."""
import json, wave
import numpy as np
from scipy.signal import butter, sosfilt

TL = json.load(open('timeline.json'))
SR, DUR = 48000, TL['duration']
S, E, STEP = TL['scenes'], TL['events'], TL['step']
n = int(SR * DUR); t = np.arange(n) / SR
rng = np.random.default_rng(1812)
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
def cel(m, dur=1.6, bright=1.0):            # czelesta: FM 1:4 + oktawa, szybki atak, długie wybrzmienie
    x = tt(dur); f = mf(m); idx = 1.4 * bright * np.exp(-x * 7)
    s = np.sin(2 * np.pi * f * x + idx * np.sin(2 * np.pi * 4 * f * x)) * np.exp(-x * 3.2) + .25 * np.sin(4 * np.pi * f * x) * np.exp(-x * 6)
    a = int(.002 * SR); s[:a] *= np.linspace(0, 1, a); s[-int(.05 * SR):] *= np.linspace(1, 0, int(.05 * SR)); return s
def pizz(m, dur=.7):                         # kontrabas pizzicato
    x = tt(dur); f = mf(m)
    s = (np.sin(2 * np.pi * f * x) + .35 * np.sin(4 * np.pi * f * x) * np.exp(-x * 7) + .12 * np.sin(6 * np.pi * f * x) * np.exp(-x * 11)) * np.exp(-x * 5)
    s += .3 * lp(rng.standard_normal(len(x)), 900) * np.exp(-x * 120)
    a = int(.004 * SR); s[:a] *= np.linspace(0, 1, a); return s
def pad(ms, dur):                            # miękka plama „smyczków”
    x = tt(dur); s = np.zeros(len(x))
    for m in ms:
        for d in (-.12, .12):
            f = mf(m + d); s += 2 * ((x * f) % 1) - 1
    s = lp(s, 1300, 2) / (2 * len(ms))
    a = int(.35 * SR); s[:a] *= np.linspace(0, 1, a); r = int(.5 * SR); s[-r:] *= np.linspace(1, 0, r); return s
def bell(m, dur=1.8):
    x = tt(dur); f = mf(m); idx = 1.0 * np.exp(-x * 5)
    s = np.sin(2 * np.pi * f * x + idx * np.sin(2 * np.pi * f * 3.5 * x)) * np.exp(-x * 2.8)
    s[:int(.002 * SR)] *= np.linspace(0, 1, int(.002 * SR)); return s
def thud(f0=110, dur=.25, bright=900):
    x = tt(dur); return np.sin(2 * np.pi * f0 * x * (1 - .25 * x / dur)) * np.exp(-x * 26) + .5 * lp(rng.standard_normal(len(x)), bright) * np.exp(-x * 45)
def crunch(dur=.11):                         # krok w śniegu: ziarnisty szum (rzadkie impulsy) w paśmie 1–6 kHz
    x = tt(dur); k = len(x)
    grains = (rng.random(k) < .06) * rng.uniform(.3, 1, k)
    g = lp(grains, 3000) * 6 + .35 * rng.standard_normal(k)
    s = bp(g, 900, 6000) * np.sin(np.pi * np.minimum(1, x / dur)) ** .7 * np.exp(-x * 9)
    return s + .4 * thud(85, dur, 300)[:k] * .5
def jingle(base=3400, k=4, spread=.05):     # adresówka / kółko z kluczem
    sig = np.zeros(int((.4 + k * spread * 1.4) * SR))
    for i in range(k):
        x = tt(.32); j = sum(a * np.sin(2 * np.pi * f * x) * np.exp(-x * d) for f, a, d in [(rng.uniform(base * .9, base * 1.1), 1, 18), (rng.uniform(base * 1.55, base * 1.75), .55, 24), (rng.uniform(base * 2.3, base * 2.5), .3, 30)])
        i0 = int(i * spread * SR * rng.uniform(.7, 1.3)); sig[i0:i0 + len(j)] += j * (1 - i * .15)
    return sig
def woof(f0=430, dur=.17):                   # krótkie, łagodne „hau”: harmoniczne z opadającą wysokością + formant
    x = tt(dur); f = f0 * (1 + .25 * np.exp(-x * 30)) * (1 - .35 * x / dur)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = sum(np.sin(h * ph) / h ** .8 for h in range(1, 9))
    s = bp(s, 350, 2200) + .25 * bp(rng.standard_normal(len(x)), 800, 3000)
    env = np.minimum(1, x / .012) * np.exp(-x * 14); return s * env
def steps(i):                                 # czasy kroków odcinka chodu nr i
    a0, a1 = TL['walks'][i]; return list(np.arange(a0, a1 - .02, STEP))

# ── tło: mieszkanie (szum, lodówka) do wyjścia, potem zimowa noc (wiatr + daleki szum miasta)
room = lp(rng.standard_normal(n), 600) * .6 + .4 * np.sin(2 * np.pi * 50 * t) + .2 * np.sin(2 * np.pi * 100 * t + 1)
place(out, room * env_seg(0, E['door'] + .2, .05, .3), 0, .011, 0)
wind = bp(rng.standard_normal(n), 200, 1500) * (1 + .5 * np.sin(2 * np.pi * .4 * t))
place(out, wind * env_seg(0, S['lock'][0], .05, .2), 0, .006, .4)                     # za szybą
place(out, wind * env_seg(E['door'] - .05, S['end'][0] + .4, .35, .5), 0, .022, 0)    # na dworze
place(send, wind * env_seg(E['door'] - .05, S['end'][0] + .4, .35, .5), 0, .006, 0)

# ── 1. wieczór: leniwe B♭maj7 czelestą, sięgnięcie po telefon
for at, m, g in ((.03, 70, .07), (.42, 74, .055), (.84, 77, .055), (1.26, 81, .05), (1.9, 77, .04), (2.3, 74, .035)):
    add(cel(m, 1.9, .8), at, g, -.3 + .15 * ((m - 70) / 4), .45)
add(pad([46, 53, 57, 62], 2.6), .02, .035, 0, .4)
x = tt(.18); add(bp(rng.standard_normal(len(x)), 900, 4000) * np.sin(np.pi * x / .18) ** 2, E['reach'] - .05, .03, .3, .05)
add(thud(260, .08, 2500), E['reach'] + .2, .05, .35, .05)

# ── 2. blokada
add(thud(92, .4, 600), E['lock'], .2, 0, .25)
x = tt(.1); add(bp(rng.standard_normal(len(x)), 1500, 5000) * np.exp(-x * 70), E['lock'] + .01, .03, 0, .2)
add(cel(77, 1.5, .7), E['lock'] + .16, .075, -.1, .45)               # F5
add(cel(74, 2.0, .7), E['lock'] + .46, .07, .1, .5)                  # D5
add(pad([43, 50, 58, 62], 2.0), E['lock'] + .2, .045, 0, .4)          # g-moll – czekanie

# ── 3. przedpokój: kroki po podłodze, klucz na haczyku, pomysł, drzwi
for at in steps(0) + steps(1): add(thud(120, .14, 700), at + .02, .08, -.1 + .3 * (at > E['door']), .12)
add(jingle(3500, 6, .06), E['jingle'], .035, .2, .3)
add(bell(86, 1.4), E['jingle'] + .1, .03, .2, .6)
add(cel(77, 1.2, .9), E['idea'] + .02, .07, -.1, .45)                 # „pomysł”: F5 → B♭5
add(cel(82, 1.8, .9), E['idea'] + .2, .07, .1, .5)
x = tt(.08); add(bp(rng.standard_normal(len(x)), 1200, 6000) * np.exp(-x * 90), E['door'] - .04, .05, .4, .15)   # klamka
add(thud(180, .1, 1800), E['door'] - .02, .05, .4, .15)
x = tt(.9); add(bp(rng.standard_normal(len(x)), 300, 2500) * np.sin(np.pi * np.minimum(1, x / .9)) ** 2, E['door'] + .05, .045, .4, .3)  # powiew zimy

# ── 4–5. spacer: kroki w śniegu + walking bass na każdym kroku, od wyjścia z bloku do zatrzymania przy psie
walk_steps = steps(2) + steps(3) + steps(4)
for i, at in enumerate(walk_steps):
    add(crunch(), at + .01, .06 * (1 if i % 2 else .85), -.12 if i % 2 else .12, .1)
# linia basu: B♭ C D F | E♭ F G A | B♭ D C A | B♭ ... (4 kroki na takt)
BASS = [34, 36, 38, 41, 39, 41, 43, 45, 46, 50, 48, 45, 46, 41, 43, 45]
grid = np.arange(S['out'][0], S['punch'][0] - .02, STEP)
for i, at in enumerate(grid):
    g = .085 if at < E['stop'] else .065
    add(pizz(BASS[i % len(BASS)] + 12, .6), at, g, -.15, .15)
# czelesta: prosta melodia co dwa kroki (B♭-dur), w dniu 14 oktawę wyżej i gęściej
MEL = [74, 77, 81, 79, 77, 74, 72, 74, 77, 79, 81, 82, 81, 77, 79, 74]
for i, at in enumerate(np.arange(S['out'][0] + STEP, S['d14'][0] - .05, 2 * STEP)):
    add(cel(MEL[i % len(MEL)], 1.4, .8), at + .004, .05, .25 - .1 * (i % 3), .4)
for i, at in enumerate(np.arange(S['d14'][0], S['punch'][0] - .05, STEP)):
    add(cel([82, 86, 89, 86, 84, 81, 82, 86, 89, 93, 89, 86][i % 12], 1.2, .9), at + .004, .045, .3 - .15 * (i % 4), .4)
add(pad([46, 53, 58, 62], 1.5), S['d14'][0], .05, 0, .5)

# ── dzień 7: pies – drobne kroki, adresówka, „hau”, zdziwienie → uśmiech
for at in np.arange(E['dog'], E['dog'] + .5, .13): add(crunch(.05) * .6, at, .045, .5, .05)
add(jingle(4200, 4, .07), E['dog'] + .05, .025, .5, .3)
add(cel(84, 1.0, 1.0), E['stop'] + .06, .05, -.2, .4)                  # zdziwienie: C6
add(woof(), E['woof'], .085, .35, .2)
add(cel(81, 1.2, .9), E['woof'] + .2, .055, -.1, .45); add(cel(86, 1.6, .9), E['woof'] + .36, .055, .1, .5)   # uśmiech: A5 → D6

# ── dzień 14: podskoki psa – adresówka i miękkie lądowanie
hops = np.arange(E['jump'] + .3125, S['punch'][0] - .02, 1 / 3.2)
for at in hops: add(jingle(4200, 3, .04), at - .15, .02, .4, .25); add(thud(140, .08, 900), at, .035, .35, .05)
add(woof(470, .14), E['jump'] + .55, .06, .4, .2)

# przejścia między miejscami: krótki, miękki „powiew”
for cu in TL['cuts']:
    x = tt(.3); add(bp(rng.standard_normal(len(x)), 500, 4000) * np.sin(np.pi * x / .3) ** 2, cu - .17, .012, 0, .1)

# ── 6. puenta: cisza i czekanie (ogon stuka o śnieg), drzwi, ciepłe zakończenie
add(pad([39, 46, 50, 55], 1.0), S['punch'][0] + .02, .045, 0, .5)                    # E♭
for at in np.arange(S['punch'][0] + .15, E['open'], .19): add(crunch(.04) * .5, at, .03, .3, .05)   # ogon
add(cel(79, 1.3, .7), S['punch'][0] + .1, .05, -.2, .45)
x = tt(.08); add(bp(rng.standard_normal(len(x)), 1200, 6000) * np.exp(-x * 90), E['open'] - .03, .045, -.2, .15)
add(thud(170, .1, 1600), E['open'], .045, -.2, .15)
add(pad([39, 46, 55, 62], 1.2), E['open'] + .05, .06, 0, .5)                       # E♭maj7
add(pad([41, 48, 57, 60], .8), E['open'] + .75, .06, 0, .5)                        # F
add(pad([46, 53, 58, 62], 1.0), E['open'] + 1.3, .06, 0, .5)                       # B♭
for i, m in enumerate([70, 74, 79, 82, 86]): add(cel(m, 1.6, .9), E['open'] + .08 + i * .07, .05, -.3 + .15 * i, .45)
add(woof(480, .13), E['open'] + .5, .055, .3, .2)
for at in np.arange(E['open'] + .32 + .3125, S['end'][0] - .1, 1 / 3.2): add(jingle(4200, 3, .04), at - .15, .018, .35, .25)
add(cel(81, 1.4, .9), E['open'] + .8, .05, .1, .45); add(cel(82, 2.0, .9), E['open'] + 1.32, .055, 0, .5)

# ── plansza końcowa: dwa dzwonki i B♭maj9
add(bell(82, 2.0), S['end'][0] + .08, .075, 0, .6)
add(bell(86, 2.0), S['end'][0] + .26, .06, .1, .6)
for i, m in enumerate([58, 62, 65, 69, 72]): add(cel(m, 2.2, .7), S['end'][0] + .1 + i * .05, .045, -.3 + .15 * i, .5)
add(pad([46, 53, 57, 60], 2.2), S['end'][0] + .05, .05, 0, .5)
add(pizz(46, 1.2), S['end'][0] + .05, .1, -.1, .2)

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
