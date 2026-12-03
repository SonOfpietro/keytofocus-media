"""Dźwięk do rolki „Gitara w kącie” – wszystko syntezowane (numpy/scipy), czasy z timeline.json.
Motyw: gitara akustyczna (Karplus-Strong). Najpierw jeden fałszywy akord po trzech latach, potem
dzień 2 (niepewnie, brzęczy), dzień 5 (równe bicie), dzień 9 (płynne arpeggio). W przedpokoju gitara
słychać zza ściany, cichnie po pukaniu sąsiada i wraca – już pianissimo. Pisze mix.wav."""
import json, wave
import numpy as np
from scipy.signal import butter, sosfilt

TL = json.load(open('timeline.json'))
SR, DUR = 48000, TL['duration']
S, E, MUS = TL['scenes'], TL['events'], TL['music']
n = int(SR * DUR); t = np.arange(n) / SR
rng = np.random.default_rng(12)
def lp(x, fc, o=2): return sosfilt(butter(o, fc, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, fc, o=2): return sosfilt(butter(o, fc, 'high', fs=SR, output='sos'), x, axis=0)
def bp(x, f1, f2, o=2): return sosfilt(butter(o, [f1, f2], 'band', fs=SR, output='sos'), x, axis=0)
def mf(m): return 440 * 2 ** ((m - 69) / 12)

out = np.zeros((n, 2)); send = np.zeros((n, 2)); gtr = np.zeros((n, 2))
def place(buf, sig, at, g, pan=0.0):
    i0 = int(at * SR); m = min(len(sig), n - i0)
    if m <= 0 or i0 < 0: return
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i0:i0 + m] += np.stack([sig[:m] * l, sig[:m] * r], 1) * 1.414 * g
def add(sig, at, g, pan=0.0, rev=.3):
    place(out, sig, at, g, pan); place(send, sig, at, g * rev, pan)

# ── Karplus-Strong: blokowo (każdy blok długości N zależy tylko od poprzednich), potem korekta stroju przez resampling
def ks(freq, dur=3.0, bright=.55, decay=.996, pick=.16):
    N = max(8, int(SR / freq)); L = int(dur * SR)
    exc = rng.uniform(-1, 1, N)
    for _ in range(int(1 + (1 - bright) * 4)): exc = .5 * (exc + np.roll(exc, 1))
    d = max(1, int(N * pick)); exc = exc - np.roll(exc, d)
    y = np.zeros(L + N + 1); y[1:N + 1] = exc
    k = 1
    while (k + 1) * N + 1 <= len(y):
        a, b = k * N + 1, (k + 1) * N + 1
        y[a:b] += decay * .5 * (y[a - N:b - N] + y[a - N - 1:b - N - 1]); k += 1
    y = y[1:L + N]
    ratio = freq / (SR / (N + .5))
    src = np.arange(L) * ratio
    y = np.interp(src, np.arange(len(y)), y)
    y *= np.minimum(1, np.arange(L) / (.002 * SR))
    return y / (np.abs(y).max() + 1e-9)

CH = {'G': [43, 47, 50, 55, 59, 67], 'C': [48, 52, 55, 60, 64], 'D': [50, 57, 62, 66], 'Em': [40, 47, 52, 55, 59, 64], 'Cmaj7': [48, 52, 55, 59, 64]}
SOUR = [-45, 12, 60, -35, 75, -25]  # po trzech latach w kącie struny nie trzymają stroju (centy)

def note(m, at, g, pan=0., dur=3.2, bright=.55, decay=.996, cents=0., buzz=0., dead=False):
    f = mf(m) * 2 ** (cents / 1200)
    if dead:
        s = ks(f, .35, .3, .93) * .6
        th = lp(rng.standard_normal(int(.05 * SR)), 500) * np.exp(-np.arange(int(.05 * SR)) / SR / .012)
        s[:len(th)] += th * .8
    else:
        s = ks(f, dur, bright, decay)
    if buzz:
        L = min(len(s), int(.35 * SR)); env = np.abs(s[:L])
        s[:L] += bp(rng.standard_normal(L), 1800, 5200) * env * .9 * buzz * np.exp(-np.arange(L) / SR / .12)
    place(gtr, s, at, g, pan)

def strum(ev):
    ch = ev['ch']; notes = CH['G'] if ch == 'Gsour' else CH[ch]
    up = ev.get('up', 0); seq = list(reversed(notes[2:])) if up else notes
    for i, m in enumerate(seq):
        j = rng.uniform(-.004, .004)
        dead = ev.get('dead', 0) and i == 1
        note(m, ev['t'] + i * ev['spread'] + j, ev['g'] * (0.85 + .3 * rng.random()) * (.7 if up else 1) * .32,
             pan=-.25 + .5 * i / max(1, len(seq) - 1), bright=.62 if not up else .7,
             cents=SOUR[i] if ch == 'Gsour' else rng.uniform(-3, 3), buzz=ev.get('buzz', 0) * (i in (2, 3)), dead=dead,
             dur=4.0 if ch in ('Cmaj7', 'Gsour') else 2.8)

for ev in MUS:
    if ev['k'] == 'strum': strum(ev)
    else:
        soft = ev.get('soft', 0)
        note(ev['n'], ev['t'], (.2 if soft else .34) * (0.9 + .2 * rng.random()), pan=-.3 + .6 * ((ev['n'] - 40) / 25), bright=.5 if soft else .6, dur=2.6)

# miękki tłumik strun po pukaniu: gitara milknie między mute a resume
genv = np.ones(n)
i0, i1 = int(E['mute'] * SR), int((E['resume'] - .08) * SR)
genv[i0:i1] = 0
ramp = int(.07 * SR); genv[i0:i0 + ramp] = np.linspace(1, 0, ramp)
gtr *= genv[:, None]
L = int(.06 * SR); mute = lp(rng.standard_normal(L), 900) * np.exp(-np.arange(L) / SR / .015)
place(gtr, mute, E['mute'], .25, -.1)

# rezonans pudła + zza ściany: od sceny w przedpokoju do planszy końcowej gitara jest stłumiona
body = gtr + bp(gtr, 90, 260) * 1.4 + bp(gtr, 380, 520) * .5
body = lp(body, 6500)
muff_amt = np.clip((t - (S['note'][0] - .08)) / .16, 0, 1) * (1 - np.clip((t - (S['end'][0] - .15)) / .17, 0, 1))
muff = lp(body, 650, 3) * .62
gmix = body * (1 - muff_amt)[:, None] + muff * muff_amt[:, None]
out += gmix * 1.0; send += body * (1 - muff_amt)[:, None] * .32 + muff * muff_amt[:, None] * .08

# ── tło: cichy pokój, daleki szum miasta
room = lp(rng.standard_normal((n, 2)), 260) * .02 + lp(hp(rng.standard_normal((n, 2)), 300), 1800) * .006
out += room
# deszcz za oknem w dniu 2 (cichutko)
rain_env = np.clip((t - E['day2']) / .3, 0, 1) * (1 - np.clip((t - (E['day5'] - .2)) / .4, 0, 1))
rain = bp(rng.standard_normal((n, 2)), 1200, 7000) * (1 + .6 * (rng.random((n, 2)) > .997))
out += rain * rain_env[:, None] * .022

# ── delikatny pad: wieczór z telefonem, przedpokój, plansza końcowa (pod gitarą znika)
def pad(notes, a, b, g):
    a = max(0, a); b = min(DUR, b); i0, i1 = int(a * SR), int(b * SR); k = i1 - i0; x = np.arange(k) / SR
    env = np.minimum(1, x / .7) * np.minimum(1, (k / SR - x) / .7)
    sig = np.zeros((k, 2))
    for j, m in enumerate(notes):
        for d, side in ((-.05, 0), (.05, 1)):
            f = mf(m) * 2 ** (d / 12); sig[:, side] += (np.sin(2 * np.pi * f * x + j) * .6 + np.sin(2 * np.pi * 2 * f * x) * .1) * env
    sig = lp(sig, 1600) * (.8 + .2 * np.sin(2 * np.pi * .15 * x))[:, None]
    out[i0:i1] += sig * g; send[i0:i1] += sig * g * .6
pad([52, 59, 62, 66], 0, S['chord'][0] + .5, .045)
pad([52, 55, 59, 64], E['mute'] + .1, S['end'][0] + .2, .02)
pad([55, 59, 62, 69], S['hang'][0] - .2, S['hang'][1] + .3, .03)
pad([48, 55, 59, 64], S['end'][0] - .1, DUR, .03)

# ── zdarzenia
def click(L=.008, fc=3000, tau=.002):
    k = int(L * SR); return hp(rng.standard_normal(k), fc) * np.exp(-np.arange(k) / SR / tau)
# przewijanie: ciche szklane stuknięcia
for ts in TL['scrolls']:
    add(click(.012, 3500, .0025), ts, .1, .1, .1)
    x = np.arange(int(.03 * SR)) / SR; add(np.sin(2 * np.pi * 2300 * x) * np.exp(-x / .006), ts + .002, .025, .1, .2)
# telefon wibruje na stoliku
for tb in (E['buzz1'], E['buzz2']):
    L = int(.34 * SR); x = np.arange(L) / SR
    m = np.sign(np.sin(2 * np.pi * 172 * x)) * .6 + np.sin(2 * np.pi * 344 * x) * .3
    env = np.minimum(1, x / .01) * np.minimum(1, (L / SR - x) / .03) * (.8 + .2 * np.sin(2 * np.pi * 9 * x))
    add(lp(m * env, 900) + lp(rng.standard_normal(L), 3000) * env * .08, tb, .17, -.25, .15)
# szelest przy sięganiu po telefon
L = int(.4 * SR); x = np.arange(L) / SR
add(bp(rng.standard_normal(L), 600, 3000) * np.sin(np.pi * x / x[-1]) ** 2, E['grab'], .05, -.2, .2)
# kroki
for i, ts in enumerate(TL['steps']):
    L = int(.09 * SR); x = np.arange(L) / SR
    th = lp(rng.standard_normal(L), 220) * np.exp(-x / .025) * 3 + bp(rng.standard_normal(L), 1500, 4000) * np.exp(-x / .01) * .25
    far = 1 if ts < E['walkOut'] else 1 - .18 * (i - 2)
    add(th, ts, .2 * far, -.15 - (.15 * (i - 2) if ts > E['walkOut'] else 0), .2)
# brzęk kluczy (w ręce i przy wieszaniu) + kliknięcie haczyka
def jingle(at, g):
    for k in range(4):
        L = int(.25 * SR); x = np.arange(L) / SR; s = np.zeros(L)
        for f in rng.uniform(2600, 7800, 5): s += np.sin(2 * np.pi * f * x + rng.uniform(0, 6)) * np.exp(-x / rng.uniform(.03, .09))
        add(s / 5, at + k * rng.uniform(.018, .04), g * (1 - .18 * k), -.35, .35)
jingle(E['walkIn'] + .1, .05)
jingle(E['hang'] - .02, .09)
add(click(.01, 1800, .003), E['hang'], .14, -.35, .2)
# flażolet – jedna czysta nuta, gdy klucz zawisa (zapowiedź gitary)
x = np.arange(int(2.2 * SR)) / SR
harm = (np.sin(2 * np.pi * mf(79) * x) + .18 * np.sin(2 * np.pi * 2 * mf(79) * x) * np.exp(-x * 3)) * np.exp(-x * 1.6) * np.minimum(1, x / .004)
add(harm, E['hang'] + .08, .1, -.1, .55)
# pukanie do drzwi (blisko, nie stłumione)
for tk in (E['knock1'], E['knock2']):
    L = int(.16 * SR); x = np.arange(L) / SR
    k = (np.sin(2 * np.pi * 190 * x) * np.exp(-x / .03) + .5 * np.sin(2 * np.pi * 410 * x) * np.exp(-x / .018) + lp(rng.standard_normal(L), 2500) * np.exp(-x / .004) * .8)
    add(k, tk, .3, .25, .25)
# kartka wsuwana pod drzwiami
L = int((E['slideEnd'] - E['slide']) * SR); x = np.arange(L) / SR
pap = bp(rng.standard_normal(L), 1500, 6500) * (np.sin(np.pi * x / x[-1]) ** 1.5) * (.75 + .25 * rng.random(L))
add(pap, E['slide'], .07, .2, .2)
# miękkie „wejście” planszy końcowej – cichy flażolet
add(harm, S['end'][0] + .25, .06, .1, .6)
# sub pod zmianami scen
for c in TL['cues'][1:]:
    L = 1.4; x = np.arange(int(L * SR)) / SR
    add(np.sin(2 * np.pi * 52 * x) * np.sin(np.pi * x / L) ** 2, c - .45, .1, 0, .05)

# ── pogłos (konwolucja z szumem) i mastering
k = int(2.2 * SR); x = np.arange(k) / SR
ir = np.stack([rng.standard_normal(k) * np.exp(-x * 2.6), rng.standard_normal(k) * np.exp(-x * 2.5)], 1); ir = lp(ir, 5000); ir /= np.sqrt((ir ** 2).sum(0))
nf = 1 << int(np.ceil(np.log2(n + k))); wet = np.zeros_like(send)
for ch in range(2): wet[:, ch] = np.fft.irfft(np.fft.rfft(send[:, ch], nf) * np.fft.rfft(ir[:, ch], nf), nf)[:n]
mix = hp(out + wet * .7, 35)
fk = int(.12 * SR); mix[:fk] *= np.linspace(0, 1, fk)[:, None] ** .5; fe = int(.4 * SR); mix[-fe:] *= np.linspace(1, 0, fe)[:, None]
mix = np.tanh(mix / np.abs(mix).max() * 1.15) / np.tanh(1.15) * .9
with wave.open('mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
print('mix.wav ok')
