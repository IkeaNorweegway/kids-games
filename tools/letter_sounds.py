"""Pure letter sounds cut out of spoken words ("s" from "sun"), because the voice model says a lone sound as "suh".

Long sounds (s f z v m n l r and the short vowels): the steadiest bit of the sound, held for about 0.6 s.
Short sounds (b d g p t k j h w y q): the start of the word, faded out just after the vowel begins. x: the end of "fox".
"""
import numpy as np

SR = 24000
WORDS = dict(s='sun', f='fun', z='zoo', v='van', m='moon', n='noon', l='law', r='raw', a='add', e='Ed', i='hid', o='odd', u='up',
             b='but', d='duck', g='gut', p='puck', t='tuck', k='cup', h='hut', j='jug', w='won', y='yuck', q='quack', x='fox')
HOP, WIN = 120, 720       # 5 ms steps, 30 ms windows


def features(a):
    """Per step: loudness, how voiced (0..1), pitch period in samples, share of energy above 3 kHz, spectrum."""
    out = []
    w = np.hanning(WIN)
    freqs = np.fft.rfftfreq(WIN * 2, 1 / SR)
    for i in range(0, len(a) - WIN, HOP):
        f = a[i:i + WIN]
        sp = np.abs(np.fft.rfft(f * w, WIN * 2)) ** 2
        ac = np.correlate(f, f, 'full')[WIN - 1:]
        lo, hi = SR // 350, SR // 120
        k = lo + int(np.argmax(ac[lo:hi]))
        out.append((np.sqrt((f ** 2).mean()), ac[k] / (ac[0] + 1e-9) * WIN / (WIN - k), k, sp[freqs > 3000].sum() / (sp.sum() + 1e-12), np.log(sp + 1e-9)))
    return out


def fades(x, up, down):
    x = x.copy(); u, d = int(up * SR), int(down * SR)
    x[:u] *= np.linspace(0, 1, u) ** 2; x[-d:] *= np.linspace(1, 0, d) ** 1.5
    return x


def hold_noise(seg, dur, rng):
    """An unvoiced sound held: noise with the same spectrum as the recorded bit."""
    n = int(dur * SR); size = 512; w = np.hanning(size)
    spec = np.sqrt(np.mean([np.abs(np.fft.rfft(seg[i:i + size] * w)) ** 2 for i in range(0, max(1, len(seg) - size), 64)], axis=0))
    noise = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(noise * np.interp(f, np.fft.rfftfreq(size, 1 / SR), spec), n)


def hold_voice(a, centre, period, dur):
    """A voiced sound held: single pitch periods from the steady part, overlapped one after another, with a gently falling pitch."""
    n = int(dur * SR); out = np.zeros(n + 4 * period); w = np.hanning(2 * period)
    marks = [centre + k * period for k in (-1, 0, 1)]
    marks = [m0 - period // 2 + int(np.argmax(a[m0 - period // 2:m0 + period // 2])) for m0 in marks]
    t, k, order = period, 0, [0, 1, 2, 1]
    while t < n + period:
        m = marks[order[k % 4]]; g = a[m - period:m + period]
        out[int(t) - period:int(t) + period] += g * w
        t += period * (0.97 + 0.10 * t / n); k += 1
    return out[:n]


def cut(letter, a):
    a = np.asarray(a, dtype=np.float64); a = a / np.abs(a).max()
    F = features(a); loud = np.array([f[0] for f in F]); voiced = np.array([f[1] for f in F]); high = np.array([f[3] for f in F])
    on = int(np.argmax(loud > 0.03)); peak = loud.max()
    end = len(loud) - 1 - int(np.argmax(loud[::-1] > 0.03))
    isv = (voiced > 0.6) & (high < 0.5) & (loud > 0.15 * peak)
    run = next(i for i in range(on, end) if isv[i:i + 6].all())           # the vowel (or voiced sound) starts here
    if letter in 'bdgj':                                                  # these hum before they open: wait for the loud vowel
        run = next(i for i in range(on, end) if (isv[i:i + 4] & (loud[i:i + 4] > 0.45 * peak)).all())
    rng = np.random.default_rng(7)
    if letter in 'sf':
        body = [i for i in range(on, run) if high[i] > (0.6 if letter == 's' else 0.25) and voiced[i] < 0.6] or list(range(on, run))
        lo, hi = body[len(body) // 5] * HOP, body[-1 - len(body) // 5] * HOP + WIN
        return fades(hold_noise(a[lo:hi], 0.62, rng), 0.06, 0.14)
    if letter in 'mnlrzvaeiou':
        flux = np.array([np.abs(F[i + 2][4] - F[i - 2][4]).mean() if 2 <= i < len(F) - 2 else 99 for i in range(len(F))])
        if letter in 'aeiou':        # the vowel: loudest steady part
            span = [i for i in range(on, end) if loud[i] > 0.6 * peak and voiced[i] > 0.7]
            i = min(span[len(span) // 5:-max(1, len(span) // 4)], key=lambda i: flux[i])
        else:                        # the first sound: before the big change into the vowel
            first = on + int(0.03 * SR / HOP)
            change = first + int(np.argmax(flux[first:on + 60]))
            i = min(range(first, max(first + 3, change - 2)), key=lambda i: flux[i] - 2 * voiced[i])
        held = hold_voice(a, i * HOP + WIN // 2, F[i][2], 0.62)
        if letter in 'zv':           # these buzz: put the breath noise back, softly
            seg = a[max(0, i * HOP - 600):i * HOP + WIN + 600]
            airy = [j for j in range(on, run + 30) if high[j] > 0.5]
            if airy: seg = a[airy[0] * HOP:airy[-1] * HOP + WIN]
            hiss = hold_noise(np.diff(seg, prepend=0), 0.62, rng); held = held / np.abs(held).max() + (0.5 if letter == 'z' else 0.15) * hiss / np.abs(hiss).max()
        return fades(held, 0.05, 0.16)
    if letter == 'x':                # the k-s at the end of "fox"
        hiss = next(i for i in range(int(np.argmax(loud)), end) if (high[i:i + 5] > 0.6).all())
        shut = hiss - 24 + int(np.argmin(loud[hiss - 24:hiss]))           # the k closes just before the s
        return fades(a[shut * HOP:(end + 4) * HOP + WIN], 0.004, 0.08)
    tail = {'p': 0.05, 't': 0.05, 'k': 0.05, 'h': 0.07, 'j': 0.09, 'w': 0.15, 'y': 0.13, 'q': 0.13}.get(letter, 0.10)
    start = max(0, on * HOP - int(0.02 * SR))
    return fades(a[start:run * HOP + WIN // 2 + int(tail * SR)], 0.004, min(0.07, tail))
