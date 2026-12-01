"""Zakryta pianka – cichy pokój w przedszkolu: szmer korytarza za otwartymi drzwiami, który cichnie, gdy drzwi się
zamykają (stuk i zatrzask). Motyw: kalimba (szarpane metalowe języczki, F-dur pentatonika) – nowa dla tej rolki.
Pokusa: cienkie, rosnące migotanie wysokich tonów wokół pianki, ucięte stuknięciem klosza (metaliczny „tok”).
Słupki: krótki = jedna nuta, długi = trzy rosnące nuty. Zasypianie: dwa ciche oddechy i kołysanka w dół.
Telefon: dwie wibracje na blacie; drugi klosz je ucisza, klik kłódki. Drzwi do drugiego pokoju: zatrzask i skrzypnięcie.
Na koniec „plop” drugiej pianki i ciepły akord. Wszystko syntezowane, czasy z timeline.json. Pisze mix.wav."""
import json, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

TL = json.load(open('timeline.json'))
SR, DUR = 48000, TL['duration']
S, E = TL['scenes'], TL['events']
N = int(SR * DUR); T = np.arange(N) / SR
rnd = np.random.default_rng(1202)


def lp(x, fc, o=2): return sosfilt(butter(o, fc, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, fc, o=2): return sosfilt(butter(o, fc, 'high', fs=SR, output='sos'), x, axis=0)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x, axis=0)
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def prog(t, a, b): return np.clip((t - a) / (b - a), 0, 1)
def tt(d): return np.arange(int(d * SR)) / SR


out = np.zeros((N, 2)); send = np.zeros((N, 2))


def add(sig, at, g=1.0, pan=0.0, rev=.3):
    i0 = int(round(at * SR))
    if i0 >= N: return
    if i0 < 0: sig = sig[-i0:]; i0 = 0
    m = min(len(sig), N - i0)
    if m <= 0: return
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    st = np.stack([sig[:m] * l, sig[:m] * r], 1) * 1.414
    out[i0:i0 + m] += st * g; send[i0:i0 + m] += st * g * rev


# ── kalimba: podstawa + nieharmoniczny alikwot (~5,9×), krótki „klik” metalu, lekki rezonans pudła
def kalimba(m, d=2.2, bright=1.0):
    f = hz(m); t = tt(d)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t / .75)
    x += .32 * bright * np.sin(2 * np.pi * f * 5.93 * t) * np.exp(-t / .07)
    x += .12 * np.sin(2 * np.pi * f * 2.01 * t) * np.exp(-t / .25)
    click = bp(rnd.standard_normal(len(t)), 1800, 7000) * np.exp(-t / .004) * .25
    x = x + click
    x *= np.minimum(1, t / .0015)
    body = bp(x, 180, 900) * .35
    return x + body


F3, A3, C4, D4, F4, G4, A4, C5, D5, F5, G5, A5, C6 = 53, 57, 60, 62, 65, 67, 69, 72, 74, 77, 79, 81, 84


def arp(notes, at, step=.12, g=.16, pan=0.0, rev=.4):
    for k, m in enumerate(notes):
        add(kalimba(m), at + k * step, g * (1 - .06 * k), pan=pan + (k - len(notes) / 2) * .08, rev=rev)


# ── tło: cichy pokój; szmer korytarza tylko przy otwartych drzwiach
def ease(u): u = np.clip(u, 0, 1); return np.where(u < .5, 4 * u ** 3, 1 - (-2 * u + 2) ** 3 / 2)
door_open = np.where(T < E['doorOpen'], 1 - ease(prog(T, E['doorClose'], E['doorShut'])), ease(prog(T, E['doorOpen'], E['doorOpen'] + .6)))
fade_end = 1 - prog(T, S['end'][0], DUR) * .6
brown = np.cumsum(rnd.standard_normal((N, 2)), 0); brown = hp(brown, 30); brown /= np.abs(brown).max()
out += lp(brown, 200) * .035 * fade_end[:, None]
hall = bp(rnd.standard_normal((N, 2)), 250, 2400) * .0085
hall_env = lp(door_open, 4.0, 1) * (1 - prog(T, S['end'][0] - .3, S['end'][0] + .4))
out += hall * hall_env[:, None]


# ── drzwi: stuk skrzydła i zatrzask (zamknięcie); zatrzask i krótkie skrzypnięcie (otwarcie)
def thud(d=.35):
    t = tt(d)
    x = np.sin(2 * np.pi * (70 + 40 * np.exp(-t / .03)) * t) * np.exp(-t / .07)
    x += lp(rnd.standard_normal(len(t)), 500) * np.exp(-t / .03) * .8
    return x


def click(f=2600, tau=.003, d=.03):
    t = tt(d); return bp(rnd.standard_normal(len(t)), f * .6, min(f * 1.6, 20000)) * np.exp(-t / tau)


def creak(d=.5, f0=380, f1=560):
    t = tt(d); f = np.linspace(f0, f1, len(t)) * (1 + .03 * np.sin(2 * np.pi * 23 * t))
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    x = bp(saw, 300, 2500) * (.5 + .5 * np.sin(2 * np.pi * 11 * t) ** 2) * np.sin(np.pi * t / d) ** 1.5
    return x


add(thud(), E['doorShut'] - .02, .2, pan=-.55, rev=.35)
add(click(2400, .004), E['doorShut'] + .03, .1, pan=-.55, rev=.3)
add(click(2900, .003), E['doorOpen'] - .05, .08, pan=-.55, rev=.3)
add(creak(), E['doorOpen'], .03, pan=-.6, rev=.45)


# ── „plop” pianki (cień drugiej pianki i prawdziwa druga pianka na koniec)
def plop(f0=950, f1=380, d=.12):
    t = tt(d); f = f1 + (f0 - f1) * np.exp(-t / .025)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .04) * np.minimum(1, t / .002)


add(plop(), E['ghostIn'] + .05, .06, pan=.35, rev=.5)
add(plop(1100, 420, .16), E['pop2'] + .02, .12, pan=.35, rev=.45)

# ── motyw kalimby na planszach
arp([F4, A4, C5], S['hook'][0] + .05, step=.18, g=.15)
add(kalimba(F3, 3.0, .5), .05, .1, rev=.3)
add(kalimba(A4), E['ghostIn'] - .25, .13, pan=-.1)          # „jedna”
add(kalimba(C5), E['ghostIn'] + .12, .12, pan=.2)           # „dwie”
add(kalimba(D5), E['ghostIn'] + .32, .08, pan=.25)

# pokusa: migotanie wysokich tonów rośnie wokół pianki, klosz je ucina
tempt = ease(prog(T, E['temptStart'], E['domeDown'] + .2)) * (1 - prog(T, E['domeLand'] - .06, E['domeLand'] + .05))
shim = np.zeros(N)
for k, f in enumerate([2093, 2349, 2637, 3136, 3520]):
    shim += np.sin(2 * np.pi * f * T + k) * (.5 + .5 * np.sin(2 * np.pi * (3.1 + k * .7) * T + k * 1.3))
shim = shim / 5 * tempt
out += np.stack([shim * .9, shim], 1) * .028; send += np.stack([shim, shim], 1) * .02


# klosz: powietrze przy opadaniu i metaliczny „tok” o talerz
def whoosh(d=.55):
    t = tt(d); x = bp(rnd.standard_normal(len(t)), 500, 3000) * np.sin(np.pi * t / d) ** 2
    return x


def tok(d=.6, base=700):
    t = tt(d)
    x = sum(a * np.sin(2 * np.pi * base * r * t) * np.exp(-t / tau) for a, r, tau in [(1, 1, .16), (.6, 2.37, .1), (.35, 4.1, .06), (.2, 5.9, .04)])
    x += np.sin(2 * np.pi * 120 * t) * np.exp(-t / .05) * .8
    return x * np.minimum(1, t / .001)


add(whoosh(), E['domeLand'] - .5, .03, pan=.3, rev=.2)
add(tok(), E['domeLand'], .1, pan=.3, rev=.45)
add(kalimba(F3, 3.0, .4), E['domeLand'] + .02, .12, rev=.35)
add(kalimba(C4, 2.6, .5), E['domeLand'] + .12, .09, rev=.35)

# słupki: krótki – jedna nuta, długi – trzy rosnące
add(kalimba(A4), E['barsIn'] + .05, .09, pan=-.2)
for k, m in enumerate([C5, D5, F5]): add(kalimba(m), E['barsIn'] + .3 + k * .32, .1, pan=.0 + k * .12)

# zasypianie: kołysanka w dół i dwa ciche oddechy
for k, m in enumerate([F5, D5, C5, A4]): add(kalimba(m, 2.6, .6), S['sleep'][0] + .2 + k * .36, .11 - k * .01, pan=-.15, rev=.5)


def breath(d=1.3, inhale=True):
    t = tt(d); u = t / d
    env = np.sin(np.pi * u) ** 2
    lo, hi = (900, 3800) if inhale else (600, 2600)
    x = bp(rnd.standard_normal(len(t)), lo, hi) * env
    if not inhale: x += np.sin(2 * np.pi * 110 * t) * env * .06   # ciche „mmm”
    return x


add(breath(1.0, True), E['sleepRest'] + .05, .045, pan=-.2, rev=.2)
add(breath(1.25, False), E['sleepRest'] + 1.05, .05, pan=-.2, rev=.2)
add(breath(.95, True), E['sleepRest'] + 2.25 - .6, .03, pan=-.2, rev=.2)

# przejście do „dziś”
add(kalimba(G4, 2.0, .7), S['phone'][0] - .25, .08, pan=.2)
add(kalimba(D5, 2.0, .7), S['phone'][0] - .05, .08, pan=.25)


# telefon: wibracja silniczka i grzechotanie o blat
def buzz(d=.36):
    t = tt(d); f = 168
    motor = np.sign(np.sin(2 * np.pi * f * t)) * .5 + np.sin(2 * np.pi * f * t)
    rattle = bp(rnd.standard_normal(len(t)), 900, 3500) * (.5 + .5 * np.sign(np.sin(2 * np.pi * f * t)))
    env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** .6
    return (lp(motor, 900) * .8 + rattle * .5) * env


for tb in [E['buzz1'], E['buzz2']]: add(buzz(), tb, .1, pan=.35, rev=.15)

# drugi klosz i kłódka
add(whoosh(.5), E['dome2Land'] - .45, .028, pan=.3, rev=.2)
add(tok(.7, 620), E['dome2Land'], .1, pan=.3, rev=.45)
add(click(3200, .002), E['lockOn'] + .02, .09, pan=.3, rev=.25)
add(click(2200, .004), E['lockOn'] + .1, .08, pan=.3, rev=.25)
arp([F4, A4, C5], E['lockOn'] + .15, step=.09, g=.11, pan=.2)

# drugi pokój: nuty idą w lewo razem ze ścieżką
for k, m in enumerate([G4, A4, C5, D5]): add(kalimba(m), E['pathStart'] + k * .2, .1, pan=.2 - k * .22)
add(kalimba(F5, 2.4, .8), E['pathEnd'] + .05, .1, pan=-.6, rev=.5)

# zakończenie: druga pianka, ciepły akord, plansza końcowa
arp([F4, A4, C5, F5], E['pop2'] + .05, step=.1, g=.14)
add(kalimba(C6, 2.4, .6), E['pop2'] + .48, .07, pan=.3, rev=.55)
add(kalimba(F3, 3.6, .4), S['end'][0] + .05, .13, rev=.4)
arp([C4, F4, A4, C5], S['end'][0] + .15, step=.16, g=.12, rev=.5)
add(kalimba(F5, 3.0, .6), S['end'][0] + 1.0, .08, pan=.2, rev=.55)

# ── pogłos małego pokoju
L_ = int(1.0 * SR); it = np.arange(L_) / SR
ir = np.stack([rnd.standard_normal(L_), rnd.standard_normal(L_)], 1) * np.exp(-it / .3)[:, None]
ir = lp(hp(ir, 200), 6000); ir[:int(.015 * SR)] *= np.linspace(0, 1, int(.015 * SR))[:, None]
ir /= np.sqrt((ir ** 2).sum(0))
wet = np.stack([fftconvolve(send[:, c], ir[:, c])[:N] for c in range(2)], 1)
mix = out + wet * .45
mix = hp(mix, 25)
mix[:int(.02 * SR)] *= np.linspace(0, 1, int(.02 * SR))[:, None]
fo = int(.4 * SR); mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
mix /= np.abs(mix).max() / .89

with wave.open('mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
print('mix.wav', DUR, 's')
