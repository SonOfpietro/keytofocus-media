"""Dźwięk do rolki „Szalik” – wszystko syntezowane (numpy/scipy), czasy z timeline.json.
Nowy motyw: kalimba (metalowe języczki: sinus + szybko gasnący nieharmoniczny alikwot) w D-dur
i stukanie drutów jako rytm (co 0,3 s = ósemki przy 100 BPM). Arpeggio kalimby idzie w tych samych
ósemkach co druty, więc muzyka „dzierga” razem z nią.
Wieczór: cichy szum mieszkania, leniwe Dmaj7; podniesienie telefonu – miękkie „tuk”.
Blokada: głuche „bum”, zatrzask i dwie opadające nuty (Fis → D). Przedpokój: brzęk kółka z kluczem.
„No to dziergam.”: telefon stuka o stolik, dwie nuty w górę, potem druty i arpeggio:
D → Bm (dzień 2, deszcz) → G → A (dzień 5, wiatr, dochodzi bas pizzicato) → Bm → G → A (dzień 12, śnieg,
dochodzi miękka plama smyczków i melodia oktawę wyżej).
Puenta: druty milkną, przy odsłonięciu długości – zbiegający pasaż kalimby (szalik się rozwija) i miękkie
„flump” materiału; zawstydzenie – dwie nuty z lekkim podciągnięciem. Plansza końcowa: dwa dzwoneczki, Dmaj9.
Pisze mix.wav."""
import json, wave
import numpy as np
from scipy.signal import butter, sosfilt

TL = json.load(open('timeline.json'))
SR, DUR = 48000, TL['duration']
S, E = TL['scenes'], TL['events']
STEP = TL['knitStep']
n = int(SR * DUR); t = np.arange(n) / SR
rng = np.random.default_rng(1612)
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
def kal(m, dur=1.6, vel=1.0, bend=0.0):      # kalimba: podstawa + alikwot 5,4× (szybko gaśnie) + „pstryk” języczka
    x = tt(dur); f = mf(m) * (1 + bend * np.minimum(1, x / .12))
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * np.exp(-x * 2.6) + .35 * vel * np.sin(5.4 * ph) * np.exp(-x * 14) + .12 * np.sin(2 * ph) * np.exp(-x * 5)
    s += .25 * vel * bp(rng.standard_normal(len(x)), 2000, 6000) * np.exp(-x * 220)
    a = int(.002 * SR); s[:a] *= np.linspace(0, 1, a); s[-int(.06 * SR):] *= np.linspace(1, 0, int(.06 * SR)); return s
def pizz(m, dur=.9):                         # bas pizzicato
    x = tt(dur); f = mf(m)
    s = (np.sin(2 * np.pi * f * x) + .3 * np.sin(4 * np.pi * f * x) * np.exp(-x * 6)) * np.exp(-x * 5.5)
    a = int(.004 * SR); s[:a] *= np.linspace(0, 1, a); return s
def pad(ms, dur):                            # miękka plama „smyczków”: odstrojone piły, filtr dolnoprzepustowy
    x = tt(dur); s = np.zeros(len(x))
    for m in ms:
        for d in (-.12, .12):
            f = mf(m + d); s += 2 * ((x * f) % 1) - 1
    s = lp(s, 1400, 2) / (2 * len(ms))
    a = int(.35 * SR); s[:a] *= np.linspace(0, 1, a); r = int(.5 * SR); s[-r:] *= np.linspace(1, 0, r); return s
def bell(m, dur=1.8):
    x = tt(dur); f = mf(m); idx = 1.0 * np.exp(-x * 5)
    s = np.sin(2 * np.pi * f * x + idx * np.sin(2 * np.pi * f * 3.5 * x)) * np.exp(-x * 2.8)
    s[:int(.002 * SR)] *= np.linspace(0, 1, int(.002 * SR)); return s
def thud(f0=110, dur=.25, bright=900):
    x = tt(dur); return np.sin(2 * np.pi * f0 * x * (1 - .25 * x / dur)) * np.exp(-x * 26) + .5 * lp(rng.standard_normal(len(x)), bright) * np.exp(-x * 45)
def click(pitch=2400):                       # stuknięcie drutów (bambus/metal)
    x = tt(.06); return np.sin(2 * np.pi * pitch * x) * np.exp(-x * 160) + .7 * bp(rng.standard_normal(len(x)), 3000, 7000) * np.exp(-x * 260)

# ── tło mieszkania: cichy szum i lodówka; przez całą historię
room = lp(rng.standard_normal(n), 600) * .6 + .4 * np.sin(2 * np.pi * 50 * t) + .2 * np.sin(2 * np.pi * 100 * t + 1)
place(out, room * env_seg(0, S['end'][0] + .2, .05, .5), 0, .011, 0)

# ── 1. wieczór: leniwe Dmaj7 kalimbą, spojrzenie na koszyk, podniesienie telefonu
for at, m, g in ((.03, 62, .08), (.4, 66, .06), (.78, 69, .06), (1.16, 73, .055), (1.6, 74, .05), (2.05, 69, .045)):
    add(kal(m, 1.8, .8), at, g, -.3 + .12 * (m - 62) / 3, .4)
add(kal(81, 1.2, .5), E['look'] + .02, .035, .35, .6)                # zerknięcie na koszyk: wysoka nutka
x = tt(.18); add(bp(rng.standard_normal(len(x)), 900, 4000) * np.sin(np.pi * x / .18) ** 2, E['reach'] - .05, .03, -.3, .05)   # sięgnięcie
add(thud(260, .08, 2500), E['reach'] + .2, .05, -.25, .05)          # „tuk” – telefon w dłoni

# ── 2. blokada: „bum”, zatrzask, dwie opadające nuty
add(thud(92, .4, 600), E['lock'], .2, 0, .25)
x = tt(.1); add(bp(rng.standard_normal(len(x)), 1500, 5000) * np.exp(-x * 70), E['lock'] + .01, .03, 0, .2)
add(kal(66, 1.6, .7), E['lock'] + .16, .08, -.1, .45)                 # Fis4
add(kal(62, 2.0, .7), E['lock'] + .46, .075, .1, .5)                  # D4
add(pad([47, 54, 62], 2.4), E['lock'] + .2, .05, 0, .4)               # Bm – czekanie

# ── 3. przedpokój: brzęk kółka z tagiem i jasny dzwoneczek klucza
for i, dt in enumerate((0, .05, .11, .19, .3, .42)):
    x = tt(.35)
    j = sum(a * np.sin(2 * np.pi * f * x) * np.exp(-x * d) for f, a, d in [(rng.uniform(3200, 3800), 1, 18), (rng.uniform(5200, 6100), .6, 24), (rng.uniform(7400, 8600), .35, 30)])
    add(j, E['jingle'] + dt, .03 * (1 - i * .12), .1, .3)
add(bell(86, 1.6), E['jingle'] + .12, .04, .15, .6)

# ── 4. „No to dziergam.”: telefon stuka o stolik, dwie nuty w górę
add(thud(300, .1, 3000), E['putdown'] + .26, .07, -.35, .1)
add(kal(74, 1.2, .9), E['putdown'] + .1, .075, -.15, .4)              # D5
add(kal(81, 1.6, .9), E['putdown'] + .34, .07, .15, .45)              # A5

# ── druty i arpeggio na ósemkach od E.knit do puenty
CH = [  # (od, do, akord – dźwięki arpeggia, bas)
    (E['knit'], S['d2'][0] + .8, [62, 66, 69, 74], 38),      # D
    (S['d2'][0] + .8, S['d5'][0], [59, 62, 66, 71], 35),     # Bm
    (S['d5'][0], S['d5'][0] + .8, [55, 59, 62, 67], 31),     # G
    (S['d5'][0] + .8, S['d12'][0], [57, 61, 64, 69], 33),    # A
    (S['d12'][0], S['d12'][0] + .8, [59, 62, 66, 71], 35),   # Bm
    (S['d12'][0] + .8, S['d12'][0] + 1.3, [55, 59, 62, 67], 31),  # G
    (S['d12'][0] + 1.3, S['punch'][0], [57, 61, 64, 69], 33),     # A
]
PAT = [0, 1, 2, 3, 2, 1]
k = 0
for i, at in enumerate(np.arange(E['knit'], S['punch'][0] - .05, STEP)):
    add(click(2300 if i % 2 else 2650), at, .05 * (1 if i % 2 else .8), .18 if i % 2 else -.05, .08)
    ch = next(c for c in CH if c[0] - 1e-6 <= at < c[1] + 1e-6)
    layer = 1.0 if at < S['d5'][0] else 1.08
    add(kal(ch[2][PAT[i % len(PAT)]] + (12 if at >= S['d12'][0] and i % 2 == 0 else 0), 1.2, .75), at + .004, .05 * layer, -.25 + .5 * (i % 4) / 3, .35)
# bas od dnia 5 (na zmianach akordów i w półnutach)
for c0, c1, ch, b in CH:
    if c0 < S['d5'][0] - .01: continue
    for at in np.arange(c0, c1 - .05, STEP * 2): add(pizz(b + 12, .8), at, .11, -.1, .15)
# plama smyczków i melodia oktawę wyżej w dniu 12
add(pad([59, 62, 66], 1.0), S['d12'][0], .07, 0, .5)
add(pad([55, 59, 62, 67], .7), S['d12'][0] + .8, .07, 0, .5)
add(pad([57, 61, 64, 69], .9), S['d12'][0] + 1.3, .07, 0, .5)
for at, m in ((S['d12'][0] + .02, 83), (S['d12'][0] + .62, 81), (S['d12'][0] + .82, 79), (S['d12'][0] + 1.32, 81), (S['d12'][0] + 1.52, 85)):
    add(kal(m, 1.4, 1.0), at, .06, .3, .45)

# ── pogoda za oknem: deszcz (dzień 2), wiatr (dzień 5), śnieg – rzadkie wysokie dzwoneczki (dzień 12)
rain = bp(rng.standard_normal(n), 900, 7000) * .7
place(out, rain * env_seg(S['d2'][0], S['d2'][1], .12, .2), 0, .03, .3)
for at in rng.uniform(S['d2'][0], S['d2'][1] - .05, 26):
    x = tt(.03); add(bp(rng.standard_normal(len(x)), 2500, 8000) * np.exp(-x * 200), at, .015, rng.uniform(.1, .6), .1)
wind = bp(rng.standard_normal(n), 250, 1400) * (1 + .6 * np.sin(2 * np.pi * .7 * t))
place(out, wind * env_seg(S['d5'][0], S['d5'][1], .2, .25), 0, .03, .35)
for at in np.sort(rng.uniform(S['d12'][0], S['punch'][1] - .3, 9)):
    add(bell(int(rng.choice([93, 95, 98, 100])), 1.2), at, .012, rng.uniform(.2, .7), .7)
# przejścia między miejscami: krótki, miękki „powiew”
for cu in TL['cuts']:
    x = tt(.3); add(bp(rng.standard_normal(len(x)), 500, 4000) * np.sin(np.pi * x / .3) ** 2, cu - .17, .012, 0, .1)

# ── 6. puenta: rozwijający się szalik i „flump”, zawstydzenie
add(pad([50, 57, 62, 66], 2.4), S['punch'][0] + .02, .06, 0, .5)                 # D
add(kal(62, 2.0, .9), S['punch'][0] + .02, .07, -.2, .45); add(kal(74, 2.0, .9), S['punch'][0] + .04, .06, .2, .45)
for i, m in enumerate([86, 85, 83, 81, 79, 78, 76, 74, 73, 71, 69]):          # pasaż w dół, gdy kamera odsłania długość
    add(kal(m, .9, .8), E['flop'] + i * .055, .05 * (1 - i * .04), .4 - .08 * i, .3)
x = tt(.45); fl = lp(rng.standard_normal(len(x)), 500) * np.sin(np.pi * np.minimum(1, x / .45)) ** 1.5
add(fl, E['flop'] + .58, .09, .2, .15); add(thud(75, .3, 400), E['flop'] + .62, .1, .2, .15)
add(kal(69, 1.4, .8, bend=.02), E['sheep'], .07, -.1, .45)                       # „hm”
add(kal(76, 1.6, .8, bend=.03), E['sheep'] + .26, .06, .1, .5)

# ── plansza końcowa: dwa dzwoneczki i Dmaj9
add(bell(86, 2.0), S['end'][0] + .08, .08, 0, .6)
add(bell(90, 2.0), S['end'][0] + .26, .06, .1, .6)
for i, m in enumerate([62, 66, 69, 73, 76]): add(kal(m, 2.2, .7), S['end'][0] + .1 + i * .05, .05, -.3 + .15 * i, .5)
add(pad([50, 57, 61, 64], 2.2), S['end'][0] + .05, .05, 0, .5)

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
