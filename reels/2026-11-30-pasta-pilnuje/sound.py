"""Pasta pilnuje – łazienka: kafle (jasny, krótki pogłos), kapiący kran, wentylator, który włącza się razem ze światłem.
Motyw: harmonika szklana (pocierane szkło) – akord na każdą planszę; uderzane szkło przy „awansie” tubki i na planszy
końcowej. Skan: dwa ciche tyknięcia ostrości i łagodne „pi-ip”. Noc: pstryczek, wentylator, skan, potem nakrętka,
wyciskanie pasty, woda z kranu, szczotkowanie i stuknięcie szczoteczki o kubek. Wszystko syntezowane, czasy
z timeline.json (te same co w reel.mjs). Pisze mix.wav."""
import json, wave
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

TL = json.load(open('timeline.json'))
SR, DUR = 48000, TL['duration']
S, E = TL['scenes'], TL['events']
N = int(SR * DUR); T = np.arange(N) / SR
rnd = np.random.default_rng(3011)


def lp(x, fc, o=2): return sosfilt(butter(o, fc, 'low', fs=SR, output='sos'), x, axis=0)
def hp(x, fc, o=2): return sosfilt(butter(o, fc, 'high', fs=SR, output='sos'), x, axis=0)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x, axis=0)
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def ease(u): u = np.clip(u, 0, 1); return np.where(u < .5, 4 * u ** 3, 1 - (-2 * u + 2) ** 3 / 2)
def prog(t, a, b): return np.clip((t - a) / (b - a), 0, 1)


out = np.zeros((N, 2)); send = np.zeros((N, 2))


def add(sig, at, g=1.0, pan=0.0, rev=.35):
    i0 = int(round(at * SR))
    if i0 >= N: return
    if i0 < 0: sig = sig[-i0:]; i0 = 0
    m = min(len(sig), N - i0)
    if m <= 0: return
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    st = np.stack([sig[:m] * l, sig[:m] * r], 1) * 1.414
    out[i0:i0 + m] += st * g; send[i0:i0 + m] += st * g * rev


def tt(d): return np.arange(int(d * SR)) / SR


# ── światło (ta sama funkcja co w reel.mjs)
NIGHT = .14
def light(t):
    L = np.ones_like(t)
    L = np.where(t >= E['lightOff1'], 1 + (NIGHT - 1) * ease(prog(t, E['lightOff1'], E['lightOff1'] + .28)), L)
    L = np.where(t >= E['lightOn'], NIGHT + (1 - NIGHT) * ease(prog(t, E['lightOn'], E['lightOn'] + .16)), L)
    L = np.where(t >= E['lightOff2'], 1 + (NIGHT - 1) * ease(prog(t, E['lightOff2'], E['lightOff2'] + .3)), L)
    return L
LT = light(T)
fan_on = np.clip((LT - NIGHT) / (1 - NIGHT), 0, 1)
scene_out = 1 - prog(T, E['sceneOut'], S['end'][0] + .5)

# ── tło: cichy pokój + wentylator chodzi tylko przy zapalonym świetle (startuje i gaśnie z lekkim opóźnieniem)
brown = np.cumsum(rnd.standard_normal((N, 2)), 0); brown = hp(brown, 30); brown /= np.abs(brown).max()
out += lp(brown, 220) * .03 * (1 - .5 * prog(T, S['end'][0], DUR))[:, None]
fan_env = lp(fan_on, 3.0, 1) * scene_out
fan_noise = bp(rnd.standard_normal((N, 2)), 140, 900) * .012
fan_tone = (np.sin(2 * np.pi * 100 * T) + .4 * np.sin(2 * np.pi * 200 * T + .5)) * .006
out += (fan_noise + fan_tone[:, None]) * fan_env[:, None]


# ── harmonika szklana: miękki atak, delikatne dudnienie dwóch prawie równych tonów
def glass_pad(notes, a, b, g, att=.45, rel=.9, stagger=.07):
    for k, m in enumerate(notes):
        f = hz(m); t0 = a + k * stagger; d = b - t0 + rel
        t = tt(d)
        env = np.minimum(1, t / att) ** 1.6 * np.where(t > d - rel, np.clip((d - t) / rel, 0, 1) ** 1.5, 1)
        sw = 1 + .06 * np.sin(2 * np.pi * (.35 + .07 * k) * t + k)
        x = (np.sin(2 * np.pi * f * t) + np.sin(2 * np.pi * f * 1.0018 * t + .7) * .7
             + .16 * np.sin(2 * np.pi * 2 * f * t + .3) + .05 * np.sin(2 * np.pi * 3 * f * t + 1.1))
        add(x * env * sw, t0, g / (1 + .25 * k), pan=(-.35 + .7 * k / max(1, len(notes) - 1)), rev=.55)


glass_pad([57, 64, 68, 71, 73], 0.0, S['hook'][1] + .1, .028)                 # A maj9 – spokojna półka
glass_pad([54, 61, 64, 69, 68], S['job'][0], E['scanLock'], .026)             # F#m9 – telefon, skanowanie
glass_pad([50, 57, 66, 73, 76], E['scanLock'], E['lightOff1'] + .1, .03)      # D maj9 – kod rozpoznany
glass_pad([52], E['lightOff1'] + .1, E['lightOn'], .016, att=.3)               # ciemność: jeden niski ton
glass_pad([47, 54, 62, 69, 76], E['lightOn'] + .05, E['capOff'], .022, att=.6)  # Bm(add11) – 23:47
glass_pad([52, 59, 68, 73, 78], E['capOff'], E['sceneOut'] + .2, .026)        # E6/9 – mycie zębów
glass_pad([45, 52, 61, 68, 71, 76], S['end'][0], DUR - .5, .03, att=.6)       # A maj9 – plansza końcowa
out *= np.where(T > DUR - .5, np.clip((DUR - T) / .5, 0, 1), 1)[:, None]


# ── uderzane szkło (kieliszek): nieharmoniczne alikwoty
def ting(m, dur=2.4, bright=1.0):
    f = hz(m); t = tt(dur)
    x = (np.sin(2 * np.pi * f * t) * np.exp(-t / .9) + .45 * bright * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / .35)
         + .18 * bright * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t / .14))
    return x * np.minimum(1, t / .002)


add(ting(85), .25, .05, pan=.25, rev=.6)                       # cichy start
add(ting(88), E['badge'] + .05, .07, pan=.15, rev=.6)          # „awans” tubki
add(ting(95, bright=.6), E['badge'] + .2, .035, pan=.25, rev=.7)
add(ting(81), S['end'][0] + .3, .06, pan=-.1, rev=.6)          # logo na planszy
add(ting(88), S['end'][0] + .62, .05, pan=.1, rev=.6)
add(ting(92, bright=.7), S['end'][0] + 1.0, .035, pan=.2, rev=.7)


# ── krople z kranu: „plum” – szybko wznoszący się ton + mała pustka
def drip():
    t = tt(.16)
    f = 650 * np.exp(t / .045); f = np.minimum(f, 2400)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * np.exp(-t / .028) * np.minimum(1, t / .001)
    x += .3 * np.sin(2 * np.pi * 260 * t) * np.exp(-t / .02)
    return x


for d in TL['drips']:
    add(drip(), d + TL['dripFall'], .2, pan=.12, rev=.7)


# ── telefon: szum ruchu ręki
def whoosh(d=.55, lo=250, hi=1800, peak=.55):
    t = tt(d); n = bp(rnd.standard_normal(len(t)), lo, hi)
    env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2 * np.where(t / d < peak, 1, 1)
    return n * env


add(whoosh(), E['phoneUp'] - .05, .09, pan=.25, rev=.2)
add(whoosh(.5), E['phoneDown'], .06, pan=.3, rev=.2)
add(whoosh(), E['phone2Up'] - .05, .09, pan=.25, rev=.2)
add(whoosh(.5), E['phone2Down'], .06, pan=.3, rev=.2)


# ── skan: dwa tyknięcia ostrości, potem „pi-ip”
def tick(f=3200):
    t = tt(.03); return np.sin(2 * np.pi * f * t) * np.exp(-t / .004)


def beep():
    out_ = []
    for f, d in [(hz(88), .075), (hz(93), .13)]:
        t = tt(d)
        env = np.minimum(1, t / .006) * np.minimum(1, (d - t) / .02)
        out_.append((np.sin(2 * np.pi * f * t) + .12 * np.sin(2 * np.pi * 2 * f * t)) * env)
        out_.append(np.zeros(int(.03 * SR)))
    return np.concatenate(out_)


for st, lk in [(E['scanStart'], E['scanLock']), (E['scan2Start'], E['scan2Lock'])]:
    add(tick(), st + .02, .05, pan=.2, rev=.15); add(tick(2700), st + .12, .04, pan=.2, rev=.15)
    add(beep(), lk, .085, pan=.15, rev=.35)


# ── pstryczek światła: plastikowe „tlok” + mały stuk
def switch():
    t = tt(.06)
    x = bp(rnd.standard_normal(len(t)), 1200, 6000) * np.exp(-t / .004)
    x += .6 * np.sin(2 * np.pi * 140 * t) * np.exp(-t / .012)
    return x


for at in [E['lightOff1'] - .03, E['lightOn'] - .03, E['lightOff2'] - .03]:
    add(switch(), at, .12, pan=-.45, rev=.45)


# ── nakrętka: odkręcenie (seria klików + „tok” o półkę) i zakręcenie
def click(f=2600, tau=.003):
    t = tt(.02); return (bp(rnd.standard_normal(len(t)), f * .6, min(f * 1.6, 20000)) * np.exp(-t / tau))


for k in range(4): add(click(), E['capOff'] - .12 + k * .05, .07, pan=.35, rev=.2)
add(click(1500, .006), E['capOff'] + .22, .12, pan=.4, rev=.3)
for k in range(5): add(click(2900), E['capOn'] + .02 + k * .05, .06, pan=.35, rev=.2)


# ── wyciskanie pasty: miękkie mlaśnięcie z przesuwającym się filtrem
def squish(d=.36):
    t = tt(d); n = rnd.standard_normal(len(t))
    y = np.zeros_like(n)
    for i, (a, b) in enumerate([(350, 900), (600, 1500), (900, 2200)]):
        seg = (t >= i * d / 3) & (t < (i + 1) * d / 3 + .04)
        y += bp(n, a, b) * seg
    env = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5
    return lp(y, 2500) * env


add(squish(), E['squeeze'], .16, pan=.25, rev=.25)


# ── kran: skrzypnięcie dźwigni, woda z delikatnym falowaniem
def squeak(f0=900, f1=1300, d=.09):
    t = tt(d); f = np.linspace(f0, f1, len(t)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 2


add(squeak(), E['tapOn'] - .12, .025, pan=.25, rev=.4)
add(squeak(1200, 850), E['tapOff'] - .08, .022, pan=.25, rev=.4)
flow = ease(prog(T, E['tapOn'], E['tapOn'] + .12)) * (1 - ease(prog(T, E['tapOff'], E['tapOff'] + .14)))
water = bp(rnd.standard_normal((N, 2)), 500, 7000) * (1 + .35 * lp(rnd.standard_normal((N, 1)), 18) * 8)
water += bp(rnd.standard_normal((N, 2)), 180, 600) * .5
out += water * (flow * .05)[:, None]; send += water * (flow * .02)[:, None]

# ── szczotkowanie: rytmiczne pociągnięcia włosiem (szum 2,5–8 kHz), lekko na boki
t0, t1 = E['brushStart'], E['brushEnd']; rate = 4.6
n_str = int((t1 - t0) * rate)
for k in range(n_str):
    d = .19 + .03 * rnd.random(); t = tt(d)
    lo = 2300 + 500 * rnd.random()
    x = bp(rnd.standard_normal(len(t)), lo, 8000) * np.sin(np.pi * t / d) ** 2
    edge = min(1, (k + 1) / 2, (n_str - k) / 2)
    add(x, t0 + k / rate, .15 * edge * (.85 + .3 * rnd.random()), pan=.18 if k % 2 else -.02, rev=.15)

# ── szczoteczka: wyjęcie z kubka (szklane „tink”) i powrót (stuknięcie o szkło)
def clink(f=2450, g2=.5):
    t = tt(.45)
    return (np.sin(2 * np.pi * f * t) * np.exp(-t / .12) + g2 * np.sin(2 * np.pi * f * 1.61 * t) * np.exp(-t / .07)
            + .3 * np.sin(2 * np.pi * f * 2.33 * t) * np.exp(-t / .04)) * np.minimum(1, t / .001)


add(clink(2650, .3), E['brushOut'] + .02, .04, pan=-.25, rev=.5)
add(clink(), E['brushHome'] - .02, .085, pan=-.25, rev=.55)
add(clink(2700, .4), E['brushHome'] + .09, .03, pan=-.25, rev=.55)

# ── pogłos łazienki: krótki, jasny (kafle)
L_ = int(1.1 * SR); it = np.arange(L_) / SR
ir = np.stack([rnd.standard_normal(L_), rnd.standard_normal(L_)], 1) * np.exp(-it / .28)[:, None]
ir = hp(ir, 300); ir[:int(.012 * SR)] *= np.linspace(0, 1, int(.012 * SR))[:, None]
ir /= np.sqrt((ir ** 2).sum(0))
wet = np.stack([fftconvolve(send[:, c], ir[:, c])[:N] for c in range(2)], 1)
mix = out + wet * .5
mix = hp(mix, 25)
mix[:int(.02 * SR)] *= np.linspace(0, 1, int(.02 * SR))[:, None]
mix /= np.abs(mix).max() / .89

with wave.open('mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
print('mix.wav', DUR, 's')
