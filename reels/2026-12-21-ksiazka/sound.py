"""Dźwięk do rolki „Książka” – wszystko syntezowane (numpy/scipy), czasy z timeline.json.
Nowy motyw: pozytywka (metaliczne grzebienie: sinus + nieharmoniczne alikwoty 2,76× i 5,4× gasnące szybciej)
grająca własną kołysankę w F-dur na 3/4. Noc: cichy szum mieszkania i ciemna plama Fmaj7.
Telefon: szelest kołdry i „tuk”; blokada: głuche „bum”, zatrzask, dwie opadające nuty (A → F).
Kuchnia: brzęczenie lodówki i cichy brzęk kółka z kluczem. „Nie chciało mi się”: telefon stuka o szafkę,
leniwe westchnienie w dół, zawstydzone dwie nuty w górę. Czytanie: klap książki, szelest kartek, pozytywka.
Senność: pozytywka zwalnia jak nakręcana, która się kończy; sen: oddech i niska plama.
Rano: delikatny budzik (pary piknięć), przeciągnięcie – wznoszący pasaż, ciepłe Fmaj9 → B.
Plansza końcowa: dwa dzwoneczki, Fmaj9. Pisze mix.wav."""
import json, wave
import numpy as np
from scipy.signal import butter, sosfilt

TL = json.load(open('timeline.json'))
SR, DUR = 48000, TL['duration']
S, E = TL['scenes'], TL['events']
n = int(SR * DUR); t = np.arange(n) / SR
rng = np.random.default_rng(2112)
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
def mbox(m, dur=1.4, vel=1.0, detune=0.0):     # pozytywka
    x = tt(dur); f = mf(m) * (1 + detune)
    s = np.sin(2 * np.pi * f * x) * np.exp(-x * 3.2) + .45 * vel * np.sin(2 * np.pi * 2.76 * f * x) * np.exp(-x * 9) \
        + .18 * vel * np.sin(2 * np.pi * 5.4 * f * x) * np.exp(-x * 22)
    s += .12 * vel * bp(rng.standard_normal(len(x)), 3000, 9000) * np.exp(-x * 300)
    a = int(.0015 * SR); s[:a] *= np.linspace(0, 1, a); r = int(.05 * SR); s[-r:] *= np.linspace(1, 0, r); return s
def pad(ms, dur, cut=1200):
    x = tt(dur); s = np.zeros(len(x))
    for m in ms:
        for d in (-.1, .1):
            f = mf(m + d); s += 2 * ((x * f) % 1) - 1
    s = lp(s, cut, 2) / (2 * len(ms))
    a = int(.4 * SR); s[:a] *= np.linspace(0, 1, a); r = int(.5 * SR); s[-r:] *= np.linspace(1, 0, r); return s
def bell(m, dur=1.8):
    x = tt(dur); f = mf(m); idx = 1.0 * np.exp(-x * 5)
    s = np.sin(2 * np.pi * f * x + idx * np.sin(2 * np.pi * f * 3.5 * x)) * np.exp(-x * 2.4)
    a = int(.002 * SR); s[:a] *= np.linspace(0, 1, a); return s
def thud(f0=100, dur=.25, bright=900):
    x = tt(dur); return np.sin(2 * np.pi * f0 * x * (1 - .25 * x / dur)) * np.exp(-x * 26) + .5 * lp(rng.standard_normal(len(x)), bright) * np.exp(-x * 45)
def rustle(dur, f1=700, f2=5000):
    x = tt(dur); return bp(rng.standard_normal(len(x)), f1, f2) * np.sin(np.pi * x / dur) ** 2
def glide(m0, m1, dur, shape=2.0):              # miękki „ton z westchnieniem” (sinus + trochę 2. harmonicznej)
    x = tt(dur); m = m0 + (m1 - m0) * (x / dur) ** shape; ph = 2 * np.pi * np.cumsum(mf(m)) / SR
    s = (np.sin(ph) + .25 * np.sin(2 * ph)) * np.sin(np.pi * np.minimum(1, x / dur)) ** .8
    return lp(s, 1800)

# ── noc: szum mieszkania, ciemna plama (do porannego budzika)
room = lp(rng.standard_normal(n), 500) * .7 + .25 * np.sin(2 * np.pi * 50 * t)
night = env_seg(0, S['morning'][0] + .1, .05, .25)
place(out, room * night, 0, .012); place(send, room * night, 0, .004)
add(pad([41, 48, 52, 57], S['lock'][0] + .3, 900), 0, .05, 0, .4)               # Fmaj7 nisko

# hak: sięgnięcie po telefon – szelest kołdry, „tuk”, delikatny poblask ekranu
add(rustle(.35, 400, 3000), E['pickup'] - .2, .05, .2, .1)
add(thud(180, .12, 1500), E['pickup'] + .05, .05, .3, .1)
x = tt(1.2); shimmer = sum(np.sin(2 * np.pi * mf(m) * x) for m in (89, 93)) * np.exp(-x * 2.5) * np.minimum(1, x / .05)
add(shimmer, E['pickup'] + .1, .012, .2, .6)
for at in TL['ticks'][:3]:                                   # cichutkie stuknięcia kciuka o ekran
    if E['pickup'] < at + .9 < S['lock'][0]: add(thud(900, .03, 4000), at + .9, .02, .25, .05)

# blokada
add(thud(90, .3, 800), E['lock'], .2, 0, .2)
x = tt(.08); add(bp(rng.standard_normal(len(x)), 1500, 6000) * np.exp(-x * 80), E['lock'] + .02, .05, 0, .2)
add(mbox(81, 1.0, .8), E['lock'] + .14, .07, -.1, .4)
add(mbox(77, 1.4, .8), E['lock'] + .44, .07, .1, .5)

# kuchnia: lodówka i klucz
fr = env_seg(S['kitchen'][0], S['kitchen'][1], .1, .15)
hum = (np.sin(2 * np.pi * 60 * t) + .5 * np.sin(2 * np.pi * 120 * t) + .3 * lp(rng.standard_normal(n), 300)) * fr
place(out, hum, 0, .03)
for i, (m, d) in enumerate([(96, 0), (99, .07), (94, .15)]):
    add(mbox(m, .6, .5, .004 * i), E['keyglow'] + d, .02, .35, .6)

# „Nie chciało mi się wstawać.” – telefon na szafkę, westchnienie, zawstydzenie
add(thud(420, .08, 3000), E['putdown'], .05, .5, .1)
add(glide(62, 55, .75, 1.4), E['putdown'] + .35, .05, 0, .3)
add(glide(57, 60, .22, 1.0), E['sheep'], .035, 0, .3)
add(glide(60, 64, .3, .7), E['sheep'] + .24, .035, 0, .35)

# czytanie: klap książki, kartki, pozytywka (kołysanka 3/4)
add(thud(140, .18, 1200), E['bookup'], .08, 0, .15)
add(rustle(.25, 900, 6000), E['bookup'] + .02, .05, 0, .1)
for pe in (E['page1'], E['page2']): add(rustle(.32, 1200, 7000), pe, .06, .15, .15)
mel = [(72, 1), (69, 1), (65, 1), (67, 1), (69, 1), (70, 1), (69, 2), (67, 1), (65, 2), (64, 1),
       (65, 1), (69, 1), (72, 1), (74, 2), (72, 1), (69, 2), (67, 1), (65, 3)]
bass = {0: 53, 3: 48, 6: 53, 9: 48, 12: 53, 15: 46, 18: 48, 21: 53}
beat, tb, step = .34, E['bookup'] + .15, 0
for i, (m, d) in enumerate(mel):
    if tb > S['sleep'][1] - .2: break
    slow = 1 + 1.4 * np.clip((tb - E['drowsy']) / (S['sleep'][1] - E['drowsy']), 0, 1) ** 1.3    # nakręcana pozytywka zwalnia
    vel = 1 - .45 * np.clip((tb - E['drowsy']) / 1.8, 0, 1)
    sag = -.006 * np.clip((tb - E['eyes']) / 1.2, 0, 1)                                     # i lekko „siada” stroikiem
    add(mbox(m + 12, 1.6, vel, sag), tb, .07 * vel, .15 * np.sin(i), .45)
    if step in bass: add(mbox(bass[step] + 12, 1.8, .6 * vel, sag), tb, .045 * vel, -.2, .45)
    tb += d * beat * slow; step += d
add(pad([53, 57, 60, 64], S['sleep'][1] - E['bookup'], 1000), E['bookup'] + .1, .03, 0, .5)

# sen: spokojny oddech
for k in range(2):
    at = S['sleep'][0] + .15 + k * .62; add(lp(rustle(.5, 200, 1400), 900), at, .03, 0, .1)

# rano: budzik, przeciągnięcie, ciepły akord
for k in range(3):
    for j in range(2):
        x = tt(.07); beep = np.sin(2 * np.pi * 1760 * x) * np.minimum(1, x / .004) * np.minimum(1, (.07 - x) / .01)
        add(beep, E['alarm'] + k * .32 + j * .11, .06 * (1 - .15 * k), .45, .2)
x = tt(.6); add(rustle(.6, 300, 3000), E['stretch'] - .05, .05, 0, .1)
for i, m in enumerate([65, 69, 72, 76, 79, 81]): add(mbox(m + 12, 1.5, .8), E['stretch'] + i * .07, .05, -.3 + .12 * i, .4)
add(pad([41, 53, 57, 60, 64, 67], S['morning'][1] - E['stretch'] + .2, 2200), E['stretch'], .07, 0, .5)
add(pad([46, 53, 58, 62, 65], .9, 2200), S['morning'][1] - .7, .04, 0, .5)
for i, m in enumerate([84, 81]): add(mbox(m, 1.2, .7), E['alarm'] + .55 + i * .2 + .1, .04, .2 - .4 * i, .5)

# przejścia: miękkie „fuu” przy cięciach
for cu in TL['cuts']:
    x = tt(.3); add(bp(rng.standard_normal(len(x)), 500, 4000) * np.sin(np.pi * x / .3) ** 2, cu - .17, .012, 0, .1)

# plansza końcowa
add(bell(89, 2.0), S['end'][0] + .08, .08, 0, .6)
add(bell(93, 2.0), S['end'][0] + .26, .06, .1, .6)
for i, m in enumerate([65, 69, 72, 76, 79]): add(mbox(m + 12, 2.0, .7), S['end'][0] + .1 + i * .05, .045, -.3 + .15 * i, .5)
add(pad([53, 60, 64, 67], 2.2, 1600), S['end'][0] + .05, .05, 0, .5)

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
