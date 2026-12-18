"""Funkorama by Kevin MacLeod (incompetech.com), CC BY 4.0.
The source recording is supplied separately. See docs/FILM.md for the URL.
The sound effects and the music recording are kept on separate tracks.
"""
import os
os.environ['OPENBLAS_NUM_THREADS'] = '1'
from pathlib import Path
import sys
import hashlib
import subprocess as sp
import numpy as np
from scipy import signal
from scipy.io import wavfile
from cut import START, DURATION, RATE as HZ

N = round(HZ * DURATION)
SOURCE_SHA256 = '6be229815d85a0b99382b944d31098b882702c04ac7ad899e44ab7f8ba89b5ad'
TAU = np.pi * 2
rng = np.random.default_rng(41342)
random = rng.uniform


def read(path, start, duration):
    stream = sp.check_output(['ffmpeg', '-v', 'error', '-ss', str(start), '-i', str(path),
        '-t', str(duration), '-ac', '2', '-ar', str(HZ), '-f', 'f32le', 'pipe:1'])
    return np.frombuffer(stream, '<f4').reshape(-1, 2).astype(float)


def ambience():
    # The same public-domain subway, cafeteria and recorded bicycle bell as the game.
    def clip(name, start, length, at, rms, attack, tail):
        x = read(Path('assets/sounds') / (name + '.mp3'), start, length)
        x *= rms / np.sqrt(np.mean(x * x))
        x *= edge(np.arange(len(x))/HZ, attack, tail)[:, None]
        i = round((at) * HZ)
        foley.direct[i:i+len(x)] += x

    clip('ubahn-arrive', 8, 4.7, 0, .018, .09, 1.29)
    clip('mensa-bed-0', .32, 4.6, START['coffee']-.84, .017, .89, 1.3)
    clip('mensa-cutlery-1', 0, .75, START['coffee']+.51, .024, .012, .15)
    for lag in (.49, 2.67):
        clip('bike-bell', 0, 1.5, START['bike']+lag, .026, .004, .22)
    clip('ui-go', 0, .6, START['exam']+3.03, .038, .003, .095)
    clip('ui-select', 0, .5, START['auditorium']+.618, .029, .003, .07)
    clip('amb-birds', 1, 5, START['sky'], .011, .7, 1.7)


def seconds(duration):
    return np.arange(round(duration * HZ)) / HZ


def filtered(x, hz, kind='lowpass', order=2):
    sections = signal.butter(order, hz, btype=kind, fs=HZ, output='sos')
    return signal.sosfilt(sections, x, axis=0)


def noise(t, low, high):
    x = filtered(rng.standard_normal(len(t)), (low, high), 'bandpass')
    return x / max(np.std(x), .00001)


def edge(t, attack, release=.01):
    a = np.minimum(1, t / attack)
    b = np.minimum(1, (t[-1] - t) / release)
    return (a * a * (3 - 2 * a)) * (b * b * (3 - 2 * b))


def modes(t, partials):
    """Sum damped modes with independent frequencies, amplitudes and decay."""
    y = np.zeros_like(t)
    for f, v, d in partials:
        y += v * np.sin(TAU * f * t) * np.exp(-t / d)
    return y


class Stem:
    def __init__(self):
        self.direct = np.zeros((N, 2))
        self.offset = 0
        self.send = np.zeros_like(self.direct)

    def put(self, at, x, pan=0, wet=.2):
        i = round((self.offset + at) * HZ)
        n = min(len(x), N-i)
        if n <= 0:
            return
        angle = (pan + 1) * (np.pi / 4)
        pair = np.column_stack((x * np.cos(angle), x * np.sin(angle)))[:n]
        self.direct[i:i+n] += pair
        self.send[i:i+n] += pair * wet

    def render(self, room):
        for side in range(2):
            src = self.send[:, side] + .42 * self.send[:, 1-side]
            self.direct[:, side] += signal.oaconvolve(room[side], src)[:N]
        return self.direct


foley = Stem()


def switch(at, scale, gain, pan, release=True):
    """Keycap, switch, return spring, and a resonant laptop chassis."""
    t = seconds(.096)
    for lag, amp, tone in [(0, 1, 1), (.0031, .48, .79),
                           (random(.039, .071), .38 if release else 0, 1.4)]:
        f = scale * tone
        m = modes(t, [(264*f, .31, .024), (508*f, .52, .014),
                      (947*f, .37, .007), (1735*f, .25, .008),
                      (3562*f, .22, .003)])
        x = m + noise(t, 860, 7100)*np.exp(-t/.0046)*.73
        foley.put(at+lag, x*edge(t,.00034)*gain*amp, pan, .137)


def web():
    # The catch of a taut line, a short whip, then transverse oscillation.
    foley.offset = START['swing']
    # Strike, catch and release relative to the tracking camera.
    for at,v,p in [(.093,.83,-.23),(.365,.87,.01),(.623,.69,.19),(.858,.84,-.12),(1.095,.84,.13)]:
        t = seconds(.149)
        y = noise(t, 175, 1689)*np.exp(-t/.031)
        y += 1.44*modes(t, [(112,.61,.037),(227,.41,.026)])
        foley.put(at,.085*v*y*edge(t,.002),p,.16)
    switch(1.151, 1.17, .157, -.21, False)
    t = seconds(.544)
    p = TAU*(164*t + 3.2*(1-np.exp(-t/.007)) + 13*(1-np.exp(-t/.056)))
    pluck = (np.sin(p) + .36*np.sin(2.011*p) + .107*np.sin(5.16*p))
    snap = pluck*.116*np.exp(-t/.133) + .143*noise(t,540,5700)*np.exp(-t/.024)
    foley.put(1.16, snap*edge(t,.00073), -.34+.79*np.minimum(t/.19,1), .32)
    # A pitch rise as the cable pays out. The first draw is shorter than
    # the long motion, then a soft knock at full extension.
    t = seconds(.34)
    p = TAU*(219*t+1643*t*t)
    zipline = np.sin(p)*.032 + np.sin(p*2.07)*.013
    grains = noise(t,590,4350)*(.052+.029*np.sin(TAU*(9*t + 36*t*t)))
    foley.put(1.18, (zipline+grains)*edge(t,.056,.205), np.linspace(-.38,.33,len(t)), .31)
    t = seconds(.58)
    tension = modes(t, [(92,.129,.15), (174,.1,.093), (318,.089,.092), (713,.089,.036)])
    foley.put(1.39, tension*edge(t,.0013), .31,.28)
    switch(3.087, .84, .139, .27, False)
    t = seconds(.59)
    phase = TAU*(157*t+11*(1-np.exp(-t/.055)))
    release = (np.sin(phase)+.23*np.sin(3.02*phase))*.109*np.exp(-t/.119)
    release += noise(t,310,2560)*.083*np.exp(-t/.048)
    foley.put(3.111, release * edge(t,.002), .24-.65*np.minimum(t/.28,1), .39)

    t = seconds(.312)
    thump = modes(t, [(86,.73,.083),(166,.48,.06),(468,.19,.04)])
    thump += .35 * noise(t, 96, 735) * np.exp(-t/.063)
    foley.put(5.53, .26 * thump * edge(t,.002), -.05, .18)


def lab():
    foley.offset = START['lab'] - 5
    # Footfall and rolling chair settle as we arrive at the desk.
    for at,v,p in [(5.00,.84,-.25),(5.424,.72,.01),(5.864,.54,.23)]:
        t = seconds(.203)
        x = .085*noise(t,92,627)*np.exp(-t/.048)
        x += .064*noise(t,580,3400)*np.exp(-t/.021)
        x += .12*modes(t, [(105,.71,.043),(167,.65,.023)])
        foley.put(at,v*x*edge(t,.002),p,.39)
    switch(6.582,.73,.081,-.064)
    switch(6.674,.62,.045,.093)
    # Uneven groups under the typing animation, with short key-up clacks.
    for i,at in enumerate([7.305,7.416,7.492,7.627,7.701,7.793,7.883,
                           8.066,8.225,8.304,8.392,8.448,8.549,8.631,
                           8.792,8.919,9.006,9.122,9.209,9.287,9.376,9.511,9.593]):
        space = i in (6,14,20)
        switch(at,.58 if space else random(.78,1.28),
               random(.051,.114),random(-.23,.23))
    switch(10, .7, .163, .16)


def tube():
    foley.offset = START['slide'] - 11
    # A mat crossing joints in a steel tube. The knocks speed up, pan
    # around a bend and acquire several short reflections in the enclosure.
    hits = [11.021, 11.487, 11.928, 12.305, 12.677, 13.006, 13.293,
            13.561, 13.811, 14.049, 14.27, 14.485, 14.69, 14.89, 15.079, 15.269, 15.444]
    t = seconds(.53)
    for i,at in enumerate(hits):
        position = (at - 11)/4.5
        s = 1 + position*.28 + random(-.05,.05)
        p = .48*np.sin(position*TAU - 1)
        tube = modes(t, [(127*s, .61, .095), (203*s, .36, .088),
                         (336*s,.51,.069), (741*s, .21, .061), (1404*s, .16,.051)])
        mat = .48*noise(t, 105, 2610)*np.exp(-t/.031)
        strength = .148 if i == 0 else random(.061,.101)
        x = strength*(tube+mat)*edge(t,.00193)
        foley.put(at,x,p,.26)
        foley.put(at+.032,x*.34,-p,.08)
        foley.put(at+.061,x*.21,p,.07)
    # A contact mic perspective during the short cut inside the tube.
    # A train of uneven little impulses excites its hollow metal modes.
    t = seconds(1.99)
    impulses = np.zeros_like(t)
    for i in range(520):
        index = int(random(0,len(t)))
        impulses[index] = random(-1,1)
    h = seconds(.181)
    tube = modes(h, [(147,.65,.051), (204,.4,.037), (362,.74,.018),
                     (534,.26,.026), (841,.23,.015), (1597,.15,.008)])
    roll = signal.oaconvolve(impulses,tube)[:len(t)]
    roll /= np.std(roll)
    angular = TAU*(2.25*t+t*t*.63)
    texture = (.044 + .016*np.cos(angular))*edge(t,.28,.234)
    foley.put(13.247,roll*texture,.29*np.sin(angular*.55),.244)
    # Landing on the rubber lip, with a slap followed by tiny bounces.
    for at,v in [(15.602,.233),(15.699,.08),(15.779,.033)]:
        t = seconds(.289)
        y = modes(t, [(79, .83,.076), (141,.72,.062), (347,.42,.049)])
        y += .54*noise(t, 270, 2861)*np.exp(-t/.023)
        foley.put(at,y*edge(t,.0028)*v,.074,.29)


def bikes():
    foley.offset = START['bike'] - 16.5
    # Two distinct hub ratchets. Only freewheel sections make the rapid clicks.
    for start,length,rate,p0,p1,v in [
        (16.486,.549,26,-.53,.1,.049),(17.821,.531,31,.46,.07,.031),
        (18.59,.839,37,-.59,.48,.053),(20.496,1.317,46,.58,-.64,.057)
    ]:
        at = 0
        while at < length:
            u = at/length
            t = seconds(.033)
            x = modes(t,[(1421,.57,.0023),(2836,.49,.002),(4730,.24,.0018)])
            x += .51*noise(t,900,5700)*np.exp(-t/.0021)
            amp = v*(.71+.28*np.cos(u*TAU*3))*random(.84,1.14)
            foley.put(start+at,x*edge(t,.00017)*amp,p0+(p1-p0)*u,.161)
            at += 1/(rate*(1+.32*u))
    # Three sets of tyres meet paving joints. Each rider passes the
    # camera from a different side and the riders bunch up at the line.
    t = seconds(.105)
    for i, at in enumerate([16.56,17.093,17.616,18.127,18.63,19.12,19.598,20.056,20.49,20.912,21.32,21.719]):
        for rider in (-1,0,1):
            lag = .133 - i*.008
            rub = noise(t, 94, 730)*np.exp(-t/.016)
            click = noise(t, 1351, 4051)*np.exp(-t/.004)
            y = rub*.047 + click*.033
            y += modes(t,[(168 + 21*rider,.051,.021),(359,.037,.014)])
            foley.put(at+lag*rider,y*edge(t,.0011),rider*.42,.13)


def hall():
    # Fixed arrival times and a progressively darker diffuse tail. Both
    # channels share the same dimensions, with different reflection paths.
    ir = []
    t = seconds(1.48)
    for side in range(2):
        env = edge(t,.098,.13) * (t > .027)
        cloud = noise(t, 230, 3800)*np.exp(-t/.217)
        cloud += .58*noise(t,2200,8000)*np.exp(-t/.104)
        cloud *= env
        cloud *= .69 / np.sqrt(np.sum(cloud*cloud))
        for at, level in [(13,.27),(22,-.31),(38,.23),(49,.16),(78,-.13)]:
            cloud[round((at+random(-2,2))*HZ/1000)] += level
        ir.append(cloud)
    return ir


def db(v):
    return 20*np.log10(max(v, 1e-10))


def loudness(samples):
    # BS.1770 K weighting and overlapping 400 ms windows at 48 kHz.
    y = signal.lfilter([1.53512486,-2.69169619,1.19839281],
                       [1.,-1.69065929,.73248077], samples, axis=0)
    y = signal.lfilter([1.,-2.,1.], [1.,-1.99004745,.99007225], y, axis=0)
    hops = np.mean(np.sum(y*y,axis=1).reshape(-1,HZ//10),axis=1)
    blocks = np.convolve(hops,np.ones(4)/4,'valid')
    live = blocks[blocks>10**((-70+.691)/10)]
    return -.691 + 10*np.log10(np.mean(live[live > .1*np.mean(live)]))


def master(source):
    if hashlib.sha256(source.read_bytes()).hexdigest() != SOURCE_SHA256:
        raise ValueError('Different source recording. Check its licence and cue timing.')
    music = read(source, 0, DURATION)
    assert music.shape == (N,2)
    music *= .126 / np.sqrt(np.mean(music*music))
    fx = foley.render(hall())
    t = seconds(DURATION)
    # First 47.5 seconds of the stereo recording. End during the break.
    cue = np.interp(t,
        [0,2.1,4.7,5.79,5.91,6.43,10.5,11,13,16,18.9,21.58,22.07,24,26,29.3,30.77,31.72,32.4,32.8,33.5,37,38,43,46.6,47.36],
        [.76,.83,1,.95,.56,1,.84,1,.9,.98,.69,.66,.82,1,1,.7,.74,.81,1,.72,1,1,.9,1,1,0])
    fx *= np.interp(t - START['swing'], [1, 1.11, 3.45, 3.75], [1, .77, .77, 1])[:, None]
    mix = music*cue[:,None] + fx
    mix *= edge(t,.016,.085)[:,None]
    mix = filtered(mix,25,'highpass')

    # Light tape-style saturation tames the combined drum and key transients.
    target = -15.3
    gain = 10**((target-loudness(mix))/20)
    for _ in range(3):
        y = .82*np.tanh(mix*gain/.82)
        level = loudness(y)
        gain *= 10**((target-level)/20)
    # Check true peak in addition to absolute sample peak for codec headroom.
    peak = db(np.abs(signal.resample_poly(y,4,1,axis=0)).max())
    if peak > -1.5:
        y *= 10 ** ((-1.5-peak)/20)
    print(f'{level:.2f} LUFS, sample peak {db(np.abs(y).max()):.2f} dBFS, '
          f'true peak {min(peak,-1.5):.2f} dBTP')
    assert y.shape == (N,2) and np.isfinite(y).all() and np.abs(y).max() < .9
    dither = rng.random(y.shape)-rng.random(y.shape)
    return np.round(y*32767 + dither).astype(np.int16)


if __name__ == '__main__':

    ambience()
    web()
    lab()
    tube()
    bikes()
    destination = Path(sys.argv[2])
    destination.parent.mkdir(exist_ok=True,parents=True)
    wavfile.write(destination,HZ,master(Path(sys.argv[1])))
    print(destination)
