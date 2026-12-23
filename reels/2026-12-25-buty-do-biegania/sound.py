"""Dźwięk do rolki „Buty do biegania” – wszystko syntezowane (numpy/scipy), czasy z timeline.json.
Nowy instrument: szarpana gitara Karplusa–Stronga w A-dur; rytm robią kroki – chrzęst śniegu i miękki bęben pod stopą.
Hak: budzik z dzwonkami (milknie po klepnięciu), senne arpeggio A → D, telefon w dłoni rozbłyska.
Blokada: muzyka milknie, „bum”, dwie opadające nuty i tykanie zegara do ósmej. Buty: dzwoneczek klucza na półce,
„hmm”, uśmiech (pasaż w górę), szelest i zerwana metka – akord A-dur na start biegu.
Dzień 2: ciężkie kroki co 0,4 s i sapanie; pani z kijkami: szybkie stuknięcia kijków jadą z lewej na prawo,
gitara „schodzi” z żartem. Dzień 5: kroki co 0,31 s, bas i półgłośne akordy. Dzień 12: kroki co 0,25 s,
on mija stukające kijki (świst), melodia w górę, wróble o wschodzie; kadencja D → E → A przy zatrzymaniu
i długi, zadowolony wydech. Plansza końcowa: A6/9 i dwa dzwoneczki. Pisze mix.wav."""
import json, wave
import numpy as np
from scipy.signal import butter, sosfilt, lfilter

TL = json.load(open('timeline.json'))
SR, DUR = 48000, TL['duration']
S, E, G = TL['scenes'], TL['events'], TL['gait']
n = int(SR * DUR); rng = np.random.default_rng(2512)
def lp(x, fc, o=2): return sosfilt(butter(o, fc, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, fc, o=2): return sosfilt(butter(o, fc, 'high', fs=SR, output='sos'), x, axis=0)
def bp(x, f1, f2, o=2): return sosfilt(butter(o, [f1, f2], 'band', fs=SR, output='sos'), x, axis=0)
def mf(m): return 440 * 2 ** ((m - 69) / 12)
def tt(d): return np.arange(int(d * SR)) / SR
def env(x, a, d): return np.minimum(1, x / max(a, 1e-4)) * np.exp(-x * d)

out = np.zeros((n, 2)); send = np.zeros((n, 2))
def place(buf, sig, at, g, pan):
    i0 = int(round(at * SR)); m = min(len(sig), n - i0)
    if m <= 0 or i0 < 0: return
    if np.isscalar(pan): pan = np.full(m, pan)
    else: pan = pan[:m]
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i0:i0 + m] += np.stack([sig[:m] * l, sig[:m] * r], 1) * 1.414 * g
def add(sig, at, g, pan=0.0, rev=.25):
    place(out, sig, at, g, pan); place(send, sig, at, g * rev, pan)

# ── instrumenty
def ks(m, dur=1.4, bright=.7, damp=.996):         # gitara: Karplus–Strong (szum w pętli z uśrednianiem)
    f = mf(m); N = int(round(SR / f)); L = int(dur * SR)
    exc = rng.uniform(-1, 1, N); exc = lp(exc, 1500 + 6000 * bright)
    x = np.zeros(L); x[:N] = exc
    a = np.zeros(N + 2); a[0] = 1; a[N] = -damp * .5; a[N + 1] = -damp * .5
    y = lfilter([1.0], a, x)
    y = lp(y, 2500 + 5000 * bright); r = int(.03 * SR); y[-r:] *= np.linspace(1, 0, r)
    return y / (np.abs(y[:N * 4]).max() + 1e-9)
def strum(ms, at, g, gap=.022, pan=0, rev=.3, dur=1.6, bright=.7):
    for i, m in enumerate(ms): add(ks(m, dur, bright), at + i * gap, g * (.8 + .2 * (i == len(ms) - 1)), pan + (i - len(ms) / 2) * .05, rev)
def mute(m, d=.16):                                # przytłumione szarpnięcie (akord „na dłoni”)
    s = ks(m, d + .05, .35, .9); s = s[:int(d * SR)]; return s * np.exp(-tt(d) * 18)
def bell(m, dur=1.6):
    x = tt(dur); f = mf(m); s = np.sin(2 * np.pi * f * x + 1.0 * np.exp(-x * 5) * np.sin(2 * np.pi * f * 2.76 * x)) * np.exp(-x * 2.8)
    a = int(.002 * SR); s[:a] *= np.linspace(0, 1, a); return s
def pad(ms, dur, cut=1400, atk=.3):
    x = tt(dur); s = np.zeros(len(x))
    for m in ms:
        for d in (-.07, .06): s += np.sin(2 * np.pi * mf(m + d) * x + rng.random() * 6) + .3 * np.sin(4 * np.pi * mf(m + d) * x)
    s = lp(s, cut) / (2 * len(ms)); a = int(atk * SR); s[:a] *= np.linspace(0, 1, a); r = int(min(.5, dur / 3) * SR); s[-r:] *= np.linspace(1, 0, r); return s
def thud(f0=90, d=.25, br=800): x = tt(d); return np.sin(2 * np.pi * f0 * x * (1 - .35 * x / d)) * np.exp(-x * 22) + .4 * lp(rng.standard_normal(len(x)), br) * np.exp(-x * 45)
def kickSoft(): x = tt(.2); return np.sin(2 * np.pi * (48 + 40 * np.exp(-x * 30)) * x) * np.exp(-x * 18)
def crunch(v=1.0, d=.08, lo=900, hi=7000):        # śnieg pod butem: kilka mikrotrzasków + głuche „pff”
    x = tt(d + .04); s = np.zeros(len(x))
    for _ in range(9):
        i = int(rng.random() * d * SR); k = int(.004 * SR); s[i:i + k] += rng.standard_normal(min(k, len(s) - i)) * (.4 + rng.random())
    s = bp(s, lo, hi) + .5 * lp(rng.standard_normal(len(x)), 300) * np.exp(-x * 40)
    return s * v
def breath(d=.35, f1=350, f2=1600, v=1.0):
    x = tt(d); s = bp(rng.standard_normal(len(x)), f1, f2) * np.sin(np.pi * x / d) ** 1.5; return s * v
def tick(f=1900, d=.05):                            # stuk kijka o ubity śnieg / zegar
    x = tt(d); return (np.sin(2 * np.pi * f * x) + .5 * np.sin(2 * np.pi * f * 2.3 * x)) * np.exp(-x * 120) + .3 * bp(rng.standard_normal(len(x)), 2000, 8000) * np.exp(-x * 300)
def whoosh(d=.5, f0=400, f1=3000):
    x = tt(d); ph = np.cumsum(f0 + (f1 - f0) * x / d) / SR; s = rng.standard_normal(len(x))
    return bp(s, 300, 6000) * np.sin(np.pi * x / d) ** 2 * (.6 + .4 * np.sin(2 * np.pi * ph * .01))
def chirp(f0=4200, f1=5600, d=.09):
    x = tt(d); f = np.linspace(f0, f1, len(x)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * x / d) ** 2
def rip(d=.22):                                     # zrywana metka: szarpnięcie papieru i pęknięcie sznurka
    x = tt(d); g = (rng.random(len(x)) < .03).astype(float); s = bp(lp(g, 9000) + .3 * rng.standard_normal(len(x)), 1500, 9000) * np.exp(-x * 14)
    return s
def ring(d):                                         # budzik: młoteczek między dzwonkami
    x = tt(d); s = sum(np.sin(2 * np.pi * f * x) * a for f, a in [(2650, 1), (3920, .6), (5310, .35)])
    return s * (.5 + .5 * np.sign(np.sin(2 * np.pi * 17 * x))) * np.minimum(1, x / .02) * np.minimum(1, (d - x) / .03)
def steps_at(t0, t1, period, off=0.0):
    a, x = [], t0 + off
    while x < t1 - .02: a.append(x); x += period / 2
    return a

# ── tło: cisza pokoju, potem powietrze w parku
amb = lp(rng.standard_normal(n), 380) * .008; out += amb[:, None]
pk0 = S['d2'][0]; i0 = int(pk0 * SR)
air = bp(rng.standard_normal(n - i0), 200, 2500) * .012; out[i0:] += np.stack([air, np.roll(air, 400)], 1)

# 1. hak: budzik, senne arpeggio, telefon
add(ring(E['clock'] + .02), 0, .055, .55, .2)
add(thud(600, .05, 3000), E['clock'], .12, .5, .1)
for i, m in enumerate([45, 52, 57, 61, 50, 57, 62, 66]): add(ks(m, 1.5, .55), .04 + i * .33, .2 - .006 * i, -.15 + .04 * i, .35)
add(breath(.6, 300, 1200, 1), E['stretch'] + .15, .05, 0, .2)
add(thud(900, .03, 5000), E['pickup'] + .18, .07, .5, .1)
add(bell(88, 1.2), E['face'] + .12, .045, .1, .5); add(bell(93, 1.2), E['face'] + .24, .035, .2, .5)

# 2. blokada: „bum”, dwie nuty w dół, tykanie do ósmej
add(thud(700, .04, 4000), S['lock'][0] + .06, .08, .3, .05)
add(thud(80, .36, 700), E['lock'], .34, 0, .25)
add(ks(61, 1.0, .4), E['lock'] + .2, .2, 0, .35); add(ks(57, 1.4, .35), E['lock'] + .48, .22, 0, .4)
add(pad([45, 52, 57, 59], S['shoes'][0] + .6 - E['lock'] - .3, 900, .4), E['lock'] + .3, .11, 0, .4)
for i in range(int((S['lock'][1] - E['lock'] - .55) / .5) + 1): add(tick(1500 if i % 2 else 1250, .04), E['lock'] + .55 + i * .5, .07, .3, .15)

# 3. buty: klucz daleko, „hmm”, uśmiech, metka
add(thud(160, .14, 900), E['put'] + .18, .10, .4, .15)
add(bell(100, 1.0), E['key'] + .05, .045, -.55, .6); add(bell(105, .8), E['key'] + .17, .03, -.55, .6)
add(ks(59, .8, .5), E['shoes'] + .02, .13, -.1, .3); add(ks(62, 1.0, .5), E['shoes'] + .2, .12, -.1, .35)
for i, m in enumerate([57, 61, 64, 69]): add(ks(m, 1.2, .7), E['smile'] + i * .09, .13, -.2 + .12 * i, .35)
add(breath(.25, 2000, 8000, .5), E['grab'] - .2, .1, -.2, .1)
add(rip(), E['rip'] - .01, .32, -.2, .15); add(ks(88, .25, .9), E['rip'] + .02, .06, -.25, .2)
strum([40, 45, 52, 57, 61, 64], E['rip'] + .08, .19, .026, 0, .35, 2.0, .8)
for i in range(3): add(kickSoft(), E['rip'] + .3 + i * .2, .10 + .04 * i, 0, .05)

# 4. dzień 2: ciężkie kroki, sapanie, bas co drugi krok
st2 = steps_at(S['d2'][0], S['d2'][1], G['d2'])
for i, at in enumerate(st2):
    add(crunch(1.0, .09, 700, 5000), at, .16, -.12 if i % 2 else .12, .1); add(kickSoft(), at, .28, 0, .05)
    if i % 2 == 0: add(ks(45 if i % 4 == 0 else 40, 1.0, .45), at, .16, -.1, .25); add(breath(.42, 300, 1400, 1), at + .1, .09, 0, .15)
# 4b. przy ziemi: jego człapanie, jej szybkie kroki i kijki jadą z lewej na prawo
st2f = steps_at(S['d2feet'][0], S['d2feet'][1], G['d2feet'], .05)
for i, at in enumerate(st2f):
    add(crunch(.8, .08, 700, 5000), at, .13, .0, .08); add(kickSoft(), at, .2, 0, .05)
    if i % 2 == 0: add(ks(45 if i % 4 == 0 else 40, .9, .45), at, .14, -.1, .25)
def pani_pan(at): return float(np.clip((-380 + (at - E['pass2']) * 1300 - 540) / 700, -1, 1))
for at in steps_at(E['pass2'], S['d2feet'][1] + .3, G['pani2']):
    add(crunch(.7, .06, 1200, 7000), at, .12, pani_pan(at), .1)
for at in steps_at(E['pass2'] + .2, S['d2feet'][1] + .3, G['pani2']):
    add(tick(1900, .05), at, .16, pani_pan(at), .2)
for i, m in enumerate([64, 62, 61, 59]): add(ks(m, .5, .6), E['pass2'] + .55 + i * .16, .12, .2, .3)

# 5. dzień 5: rytm się ustala
st5 = steps_at(S['d5'][0], S['d5'][1], G['d5'])
mel5 = [73, 71, 69, 71, 73, 76]
for i, at in enumerate(st5):
    add(crunch(.85, .07, 900, 6000), at, .13, -.1 if i % 2 else .1, .08); add(kickSoft(), at, .26, 0, .05)
    add(ks([45, 52, 47, 52][i % 4] - 12 + 12, .7, .5), at, .13, -.15, .2)
    add(mute([57, 61, 64][i % 3] + 12 * 0), at + G['d5'] / 4, .06, .2, .1)
    if i % 2 == 0 and i // 2 < len(mel5): add(ks(mel5[i // 2], 1.0, .75), at + .01, .13, .15, .35)
for i in range(0, len(st5), 2): add(breath(.22, 500, 1800, .6), st5[i] + .08, .05, 0, .1)

# 6. dzień 12 przy ziemi: jej spokojne kroki i kijki, jego szybkie kroki ją mijają
for at in steps_at(S['d12feet'][0], S['d12feet'][1], G['pani12']): add(crunch(.6, .06, 1200, 7000), at, .09, .25, .1)
for at in steps_at(S['d12feet'][0] + .25, S['d12feet'][1], G['pani12']): add(tick(1900, .05), at, .12, .3, .2)
def me_pan(at): return float(np.clip((-460 + (at - E['pass12']) * 1500 - 540) / 600, -1, 1))
st12f = steps_at(E['pass12'], S['d12feet'][1] - .05, G['d12feet'])
for i, at in enumerate(st12f):
    add(crunch(1.0, .07, 900, 7000), at, .15, me_pan(at), .08); add(kickSoft(), at, .26, 0, .05)
    add(ks([45, 52, 49, 52][i % 4], .6, .6), at, .13, -.1, .2)
add(whoosh(.55), E['pass12'] + .32, .16, np.linspace(-.8, .8, int(.55 * SR)), .15)
for i, m in enumerate([69, 73, 76, 81]): add(ks(m, 1.2, .8), S['d12feet'][0] + .52 + i * .125, .13, .1, .35)

# 7. dzień 12 szeroko: pełny bieg, wschód słońca, zatrzymanie i wydech
st12 = steps_at(S['d12'][0], E['stop'] + .05, G['d12'])
mel12 = [76, 78, 76, 73]
for i, at in enumerate(st12):
    add(crunch(.95, .07, 900, 7000), at, .14, -.1 if i % 2 else .1, .08); add(kickSoft(), at, .27, 0, .05)
    add(ks([45, 52, 49, 52][i % 4], .6, .6), at, .13, -.1, .2); add(mute([61, 64, 69][i % 3]), at + G['d12'] / 4, .06, .25, .1)
    if i % 2 == 0 and i // 2 < len(mel12): add(ks(mel12[i // 2], 1.0, .8), at + .01, .14, .15, .35)
for k, (at, f0, f1) in enumerate([(12.55, 4300, 5600), (12.68, 4600, 5900), (13.05, 3900, 5200), (13.7, 4400, 6000), (13.82, 4800, 6100)]): add(chirp(f0, f1, .08), at, .035, .6 - .3 * k, .4)
strum([38, 50, 57, 62, 66], E['stop'] - .3, .14, .02, -.1, .35, 1.2)
strum([40, 52, 56, 59, 64], E['stop'], .15, .02, .0, .35, 1.2)
strum([33, 45, 52, 57, 61, 64, 69], E['hips'], .17, .024, .1, .45, 2.4, .8)
add(bell(81, 2.0), E['hips'] + .05, .06, -.2, .6); add(bell(88, 2.0), E['hips'] + .2, .05, .2, .6)
add(pad([45, 52, 57, 61, 64], 1.3, 1600, .2), E['hips'], .16, 0, .5)
add(breath(.9, 250, 1500, 1.0), E['puff'], .11, 0, .3)

# przejścia: miękki szum na cięciach
for cu in TL['cuts']: x = tt(.24); add(bp(rng.standard_normal(len(x)), 500, 4000) * np.sin(np.pi * x / .24) ** 2, cu - .14, .018, 0, .1)

# 8. plansza końcowa: A6/9
Z = S['end'][0]
strum([33, 45, 52, 59, 61, 66, 71], Z + .04, .15, .03, 0, .5, 2.2, .7)
add(bell(88, 2.0), Z + .08, .09, -.1, .6); add(bell(93, 2.0), Z + .3, .08, .1, .6)
add(pad([45, 52, 59, 61, 66], 2.2, 1500, .08), Z + .05, .17, 0, .5)

# ── pogłos i mastering
k = int(1.4 * SR); xk = np.arange(k) / SR
ir = np.stack([rng.standard_normal(k) * np.exp(-xk * 4.0), rng.standard_normal(k) * np.exp(-xk * 3.8)], 1); ir = lp(ir, 5200); ir /= np.sqrt((ir ** 2).sum(0))
nf = 1 << int(np.ceil(np.log2(n + k))); wet = np.zeros_like(send)
for ch in range(2): wet[:, ch] = np.fft.irfft(np.fft.rfft(send[:, ch], nf) * np.fft.rfft(ir[:, ch], nf), nf)[:n]
mix = hp(out + wet * .6, 30)
fk = int(.01 * SR); mix[:fk] *= np.linspace(0, 1, fk)[:, None]; fe = int(.4 * SR); mix[-fe:] *= np.linspace(1, 0, fe)[:, None]
pk = np.percentile(np.abs(mix), 99.97); mix = np.tanh(mix / pk * .95) * .9
with wave.open('mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype('<i2').tobytes())
r = lambda a, b: 20 * np.log10(np.sqrt((mix[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9)
for key, (a, b) in S.items(): print(f'{key:8s} {r(a, b):6.1f} dB')
