"""Between lectures • 24 seconds at 120 BPM. Music, effects and a stereo room.

Run python3 tools/film/soundtrack.py [destination.wav] with NumPy and SciPy.
This score uses no recordings, samples, external instruments or downloaded data.
Cue positions are seconds on the edit. The bike reprise starts on the pickup.
"""
import os
os.environ['OPENBLAS_NUM_THREADS'] = '1'
from pathlib import Path
import sys
import numpy as np
from scipy import signal
from scipy.io import wavfile

HZ = 48000
N = HZ * 24
TAU = np.pi * 2
rng = np.random.default_rng(41342)
random = rng.uniform


def seconds(duration):
    return np.arange(round(duration * HZ)) / HZ


def freq(midi):
    return 440 * 2 ** ((midi - 69) / 12)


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
        self.send = np.zeros_like(self.direct)

    def put(self, at, x, pan=0, wet=.2):
        i = round(at * HZ)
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


band, foley = Stem(), Stem()


def piano(at, notes, length, velocity=.1, reverse=False):
    """Felt, tine and a softly saturating pickup. Roll each chord by hand."""
    t = seconds(length + .18)
    for i, note in enumerate(notes[::-1] if reverse else notes):
        f = freq(note + random(-.025, .025))
        p = TAU * f * (t + .00008 * (1 - np.exp(-t * 74)))
        brightness = random(.59, .87)
        v = velocity * random(.89, 1.06)
        hammer = noise(t, 700, 3100) * .046 * np.exp(-t/.009)
        tine = np.sin(p + brightness * np.exp(-t/.155) * np.sin(2.003*p))
        tine += .16 * np.sin(p*2) * np.exp(-t/.56)
        tine += .105 * np.sin(p*6.99) * np.exp(-t/.078)
        release = np.exp(-np.maximum(0, t-length) / .046)
        x = .89 * np.tanh(tine * 1.3) * np.exp(-t / 1.25) + hammer
        band.put(at + i * random(.006, .012), v*x*edge(t, .003)*release,
                 np.clip((note-63) / 32, -.47, .47), .24)


def mallet(at, note, velocity, length=.85, bell=0, pan=0):
    """Wood bar with a touch of tuned metal on the top notes."""
    t = seconds(length)
    f = freq(note + random(-.03, .03))
    x = modes(t, [(f, 1, .34), (2*f, .079, .092),
                  (f*3.977, .29, .078), (f*9.32, .114, .032),
                  (f*13.9, .026, .019)])
    x += .071 * noise(t, 400, 4400) * np.exp(-t/.009)
    if bell:
        x += bell * modes(t, [(f*2.002, .67, .39), (f*4.05, .2, .28),
                              (f*5.31, .092, .19)])
    band.put(at, x*velocity*edge(t, .0014, length*.26), pan, .36)


def upright(at, note, duration, level=.24):
    """A finger-plucked bass with a slight pitch bend off the fingerboard."""
    f = freq(note)
    t = seconds(duration + .095)
    p = TAU*f*(t + .0013*(1 - np.exp(-t/.043)))
    pos = random(.18, .24)
    x = np.zeros_like(t)
    for k in range(1, 13):
        v = np.sin(np.pi * k * pos) / (k**1.48)
        body = 1 + .35 * np.exp(-((f*k-135)/68)**2)
        x += body*v*np.sin(k*p*(1 + k*k*.000014)) * np.exp(-t * (1.66 + k**1.45*.45))
    x += .033*noise(t, 430, 2100)*np.exp(-t/.027)
    band.put(at, level*x*1.52*edge(t, .0045, .091), -.025, .076)


def swell(at, notes, length, level):
    """Small ensemble. Individual bow pitches, staggered entries and vibrato."""
    t = seconds(length)
    for note in notes:
        for side in (-1, 1):
            f = freq(note + random(.016, .075) * side)
            vibrato = np.sin(TAU * random(4.4, 5.7) * t + random(0, TAU))
            p = TAU * f * (t + vibrato*.000067)
            y = np.zeros_like(t)
            for k, v in enumerate([1, .44, .31, .16, .08, .094, .066], 1):
                y += v*np.sin(k*p + random(0, TAU))
            env = edge(t, length*.42, length*.38)
            band.put(at + random(0, .036), env*y*level, side*random(.34,.7), .48)


def kick(at, strength):
    t = seconds(.384)
    pitch = 57*t + 1.55*(1-np.exp(-t/.014)) + .47*(1-np.exp(-t/.081))
    x = np.sin(TAU*pitch)*np.exp(-t/.091)
    x += .13*noise(t, 1100, 3300)*np.exp(-t/.004)
    band.put(at, .34*strength*np.tanh(1.37*x)*edge(t,.0013,.055), 0, .064)


def rim(at, strength):
    t = seconds(.25)
    x = modes(t, [(194, .55, .058), (374, .43, .036), (713, .51, .022),
                  (1227, .31, .022), (1961, .18, .012)])
    x += .46 * noise(t, 740, 6700) * np.exp(-t/.039)
    x += .11 * noise(t, 860, 5600) * np.exp(-t/.086)
    x *= random(.94,1.06)
    band.put(at, .175*strength*x*edge(t,.00091), -.109, .27)
    for offset in (.006,.014):
        snap = noise(t, 1100, 4100)*np.exp(-t/.018)*edge(t,.0011)
        band.put(at+offset, snap*.042*strength, random(-.47,.47), .26)


def shaker(at, strength, long=False):
    t = seconds(.213 if long else .089)
    env = np.exp(-t/(.046 if long else .015))*edge(t, .008 if long else .002)
    band.put(at, .049*strength*noise(t, 4900, 12200)*env, .26, .19)


def score():
    # A two-note fall then a step upwards recurs in the lab and on the bike.
    # The upper notes leave space for the keyboard and the submit chime.
    for at, notes, duration, v in [
        (0, [53,60,64,67,69], 1.18, .106), (1.274,[57,64,67],.27,.064),
        (1.778,[60,64,69],.19,.062), (2,[55,59,62,67],1.28,.102),
        (3.275,[55,59,64],.45,.078), (4,[53,57,60,64],.74,.092),
        (4.78,[53,59,62,64],.54,.063), (5.53,[53,59,64],.29,.06),
        (6,[52,59,62,67],1.4,.085), (7.268,[59,64,67],.34,.056),
        (8,[55,59,60,64],.69,.06), (9,[54,60,64,69],.58,.058),
        (10.02,[55,59,62,67],.75,.071),
        (11,[53,60,64,69],1.08,.085), (12.267,[57,60,64],.47,.084),
        (13,[55,59,62,67],.7,.095), (14,[55,60,64,71],.73,.087),
        (15,[53,57,60,64],.38,.093), (15.56,[52,56,62,64],.46,.089),
        (16.5,[53,60,64,67,69],1.11,.105), (17.77,[57,64,67],.239,.075),
        (18.28,[60,64,69],.172,.07), (18.5,[55,59,64,67],.69,.106),
        (19.5,[55,59,62,67],.79,.088), (20.5,[55,61,64,69],.39,.084),
        (21,[53,57,60,64],.34,.086), (21.5,[53,59,64,67],.296,.102),
        (22,[52,55,60,64,69,74],1.6,.105),
    ]:
        piano(at, notes, duration, v, reverse=(at % 1 > .2))

    # A tiny push before the second beat. Keep the 5–10 s study break spare.
    for at, note, length, amp in [
        (.018,41,.79,1),(.792,48,.26,.61),(1.282,45,.28,.8),(1.783,41,.19,.64),
        (2.016,40,.75,1),(2.79,47,.31,.7),(3.274,43,.27,.68),(3.77,40,.21,.8),
        (4.01,38,.51,1),(4.795,43,.51,.84),(5.559,47,.235,.59),
        (6,36,1.08,.86),(7.026,43,.33,.52),(8.004,33,.93,.74),(9.006,38,.6,.62),
        (10.01,43,.68,.83),(10.79,42,.2,.6),(11.015,41,.69,.8),
        (11.79,48,.23,.7),(12.272,45,.44,.74),(12.783,41,.2,.58),
        (13.01,40,.58,.87),(13.779,35,.18,.79),(14,33,.49,.93),
        (14.543,40,.205,.67),(14.785,37,.194,.76),(15,38,.4,.9),(15.56,40,.4,.97),
        (16.5,41,.725,.99),(17.283,48,.242,.71),(17.768,45,.34,.8),(18.28,41,.18,.7),
        (18.5,43,.44,.99),(19.03,47,.36,.78),(19.5,40,.61,.89),(20.28,47,.17,.6),
        (20.5,45,.33,.85),(20.781,37,.182,.6),(21,38,.34,.86),(21.5,43,.29,.86),
        (22.005,36,1.35,1),(22.539,48,.61,.5)
    ]:
        upright(at, note, length, .248 * amp)

    phrase = [(0,72,1),(.286,69,.85),(.776,67,.77),(1.025,64,.78),
              (1.286,67,.96),(1.8,69,.56),(2,71,.97),(2.521,76,.93),
              (2.802,74,.68),(3.028,71,.84),(3.788,67,.74)]
    for start in [0,16.5]:
        for offset, n, v in phrase:
            mallet(start+offset+.014,n,.142*v,.85,.39,-.07)
            if v > .84:
                mallet(start+offset+.035,n-12,.079*v,.66,0,.29)
    for at,n,v in [
        (4,69,1),(4.29,65,.66),(4.791,64,.73),(5.53,62,.6),
        (6,67,.68),(6.495,64,.59),(6.773,62,.54),(7,60,.72),
        (8.023,64,.38),(8.292,60,.36),(9.008,66,.42),(9.284,62,.4),
        (11,72,.72),(11.27,69,.7),(11.79,67,.8),(12.02,64,.76),
        (12.27,67,.69),(12.54,69,.68),(12.79,72,.81),
        (13,71,.82),(13.284,74,.86),(13.53,76,.83),(13.79,79,.87),
        (14,76,.83),(14.27,72,.83),(14.518,71,.69),(14.791,69,.67),
        (15,65,.92),(15.28,62,.65),(15.561,64,.97),(15.79,68,.71),
        (20.5,73,.93),(20.79,76,.72),(21,74,.9),(21.28,69,.72),
        (21.5,71,.99),(21.78,67,.82),(22,72,1),
    ]:
        mallet(at,n,.138*v,.78,.26, .097)
    # A sustained sixth under the final logo, with a delayed octave glint.
    mallet(22.031,76,.107,1.43,.19,-.32)
    mallet(22.293,84,.086,1.61,.7,.21)
    for start, keys, length, level in [
        (.064,[53,60,64,69],2.08,.018),(1.99,[52,59,62,67],2.04,.022),
        (3.93,[50,57,60,64],1.07,.019),(5.93,[52,59,62,67],1.44,.012),
        (9.88,[55,59,62],1.21,.016),(10.94,[53,60,64,69],2.14,.02),
        (12.94,[52,59,62,67],1.28,.02),(13.93,[52,60,64,69],1.22,.022),
        (14.97,[53,57,60,64],.72,.026),(15.52,[52,56,62,64],.93,.022),
        (16.46,[53,60,64,69],2.12,.021),(18.44,[55,59,64,67],1.21,.02),
        (19.47,[52,59,62,67],1.12,.019),(20.45,[55,61,64,69],.69,.018),
        (21.38,[55,59,62,65],.71,.022),(21.965,[52,55,60,64,69],1.73,.018),
    ]:
        swell(start,keys,length,level)
    for start, strength in [(0,.9),(2,.91),(11,.73),(13,.87),(16.5,1),(18.5,1)]:
        for offset, v in [(0,1),(.775,.56),(1.247,.75)]:
            kick(start + offset, strength*v)
        rim(start+.515,strength)
        rim(start+1.516,strength*.93)
        for i in range(8):
            shaker(start+i*.25+(i%2)*.027+.009, strength*random(.67,1), i==7)
    for at, v in [(4,.89),(4.769,.71),(6,.51),(8,.39),(9,.35),(10,.62),
                  (15,.78),(15.603,.93),(20.5,.9),(21.254,.72),(21.5,.56),(22,.95)]:
        kick(at,v)
    for at,v in [(4.516,.63),(5.53,.39),(6.525,.37),(15.285,.49),(21,.9),
                 (21.275,.52),(21.501,.89)]:
        rim(at,v)
    for i in range(16):
        shaker(4.025 + i*.247, .47 if i < 10 else .28)
    for i in range(7):
        shaker(14.773 + i*.122, .27+i*.106)
    for i in range(5):
        shaker(20.51+i*.246,.87)


    # A quiet, syncopated high part joins the reprise at the side camera.
    for i,n in enumerate([64,67,69,67,64,69,65,67, 67,71,74,71,67,74,71,67,
                          64,67,71,67,64,67,71,74, 73,69,64,69,65,69,72,69]):
        at = 17.5 + .125*i
        level = [.059,.039,.037,.031][i%4]
        if i >= 12:
            level *= 1.26
        mallet(at+.01,n,level,.157,.15,-.47 if i%2 else .41)
    for i in [0,2,4,6,8,11,13,16,19,21,24,26,28,30,31,34,36]:
        shaker(16.614+.125*i,.43 if i%2 else .61)

def chime(at, f, gain, pan, bicycle=False):
    """Split modes of a struck brass shell, or a more harmonic glass note."""
    t = seconds(1.43)
    if bicycle:
        y = modes(t, [(f*.503, .28, .122), (f, .68, .271),
                      (f*1.0045, .45, .343), (f*1.773, .25, .127),
                      (f*2.636, .177, .105), (f*3.989, .113, .087)])
        y += noise(t, 520, 6700) * .31 * np.exp(-t/.004)
    else:
        y = modes(t, [(f, 1, .264), (f*2.005, .205, .211),
                      (f*3.997, .076, .074), (f*5.22, .074, .063)])
    foley.put(at, gain*y*edge(t, .0008 if bicycle else .009, .19), pan, .41)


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
    # The first three footfalls lock into the opening notes.
    for at,v,p in [(.048,.83,-.23),(.278,.87,.01),(.49,.69,.19)]:
        t = seconds(.149)
        y = noise(t, 175, 1689)*np.exp(-t/.031)
        y += 1.44*modes(t, [(112,.61,.037),(227,.41,.026)])
        foley.put(at,.085*v*y*edge(t,.002),p,.16)
    switch(.648, 1.17, .157, -.21, False)
    t = seconds(.544)
    p = TAU*(164*t + 3.2*(1-np.exp(-t/.007)) + 13*(1-np.exp(-t/.056)))
    pluck = (np.sin(p) + .36*np.sin(2.011*p) + .107*np.sin(5.16*p))
    snap = pluck*.116*np.exp(-t/.133) + .143*noise(t,540,5700)*np.exp(-t/.024)
    foley.put(.656, snap*edge(t,.00073), -.34+.79*np.minimum(t/.19,1), .32)
    # A pitch rise as the cable pays out. The first draw is shorter than
    # the long motion, then a soft knock at full extension.
    t = seconds(.34)
    p = TAU*(219*t+1643*t*t)
    zipline = np.sin(p)*.032 + np.sin(p*2.07)*.013
    grains = noise(t,590,4350)*(.052+.029*np.sin(TAU*(9*t + 36*t*t)))
    foley.put(.676, (zipline+grains)*edge(t,.056,.205), np.linspace(-.38,.33,len(t)), .31)
    t = seconds(.58)
    tension = modes(t, [(92,.129,.15), (174,.1,.093), (318,.089,.092), (713,.089,.036)])
    foley.put(.933, tension*edge(t,.0013), .31,.28)
    switch(3.35, .84, .139, .27, False)
    t = seconds(.59)
    phase = TAU*(157*t+11*(1-np.exp(-t/.055)))
    release = (np.sin(phase)+.23*np.sin(3.02*phase))*.109*np.exp(-t/.119)
    release += noise(t,310,2560)*.083*np.exp(-t/.048)
    foley.put(3.36, release * edge(t,.002), .24-.65*np.minimum(t/.28,1), .39)
    # The sound of a piano chord played backwards makes the cut into MI.
    t = seconds(.482)
    pickup = modes(t, [(freq(n), .076, .165) for n in (55,62,69,76)])
    foley.put(4.518,(pickup*edge(t,.045,.086))[::-1],-.1,.22)


def lab():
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
    for at,n,v,p in [(10.207,79,.114,-.14),(10.317,83,.093,.13),(10.486,86,.086,.02)]:
        chime(at,freq(n),v,p)


def tube():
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
    # A double bell, an answer from the second bike, then the line.
    switch(16.955,1.6,.077,-.28,False)
    chime(17,1760,.124,-.28,True)
    chime(17.168,1754,.088,-.21,True)
    chime(19.177,1568,.062,.36,True)
    for at,p in [(16.636,-.13),(17.482,.19),(18.227,-.28),(19.515,.2),(20.286,-.31)]:
        switch(at,.63,.057,p,False)
    for at,n,pan in [(21.494,79,-.23),(21.613,83,.17),(21.773,86,-.13)]:
        chime(at,freq(n),.074,pan)
    chime(22.016,freq(84),.078,.14)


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


def master():
    room = hall()
    music = band.render(room)
    fx = foley.render(room)
    t = seconds(24)
    cue = np.interp(t,
        [0,.57,.64,.92,1.19,3.24,3.34,3.62,3.86,5,6.6,7.24,9.78,10.19,10.82,
         11,15.46,15.59,16.3,16.9,17,17.41,18,21.43,21.66,22,23.94],
        [1,.99,.73,.77,1,1,.76,.76,1,1,1,.83,.83,.74,.96,
         .93,1,.81,1,1,.74,.78,.99,1,.86,.97,1])
    # A momentary loss of high frequencies when the camera enters the
    # steel tube. Return to the brighter atrium before the rider lands.
    tube_cut = np.interp(t,[13.34,13.50,14.96,15.11],[0.,.61,.61,0.])[:,None]
    music += tube_cut * (filtered(music,1120) - music)
    mix = music*cue[:,None] + fx
    mix *= edge(t,.002,.318)[:,None]
    mix = filtered(filtered(mix,31,'highpass'),15500,order=3)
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
    print('Interval      band     effects    master   (dB RMS)')
    for a,b in [(0,5),(5,7),(7,10),(10,11),(11,15.6),(15.6,16.5),(16.5,22),(22,24)]:
        def rms(x):
            return db(np.sqrt((x[round(a*HZ):round(b*HZ)]**2).mean()))
        print(f'{a:4g}–{b:4g}    {rms(music):6.2f}    {rms(fx):6.2f}    {rms(y):6.2f}')
    assert y.shape == (N,2) and np.isfinite(y).all() and np.abs(y).max() < .9
    dither = rng.random(y.shape)-rng.random(y.shape)
    return np.round(y*32767 + dither).astype(np.int16)


if __name__ == '__main__':
    score()
    web()
    lab()
    tube()
    bikes()
    destination = Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/b44/sound.wav')
    destination.parent.mkdir(exist_ok=True,parents=True)
    wavfile.write(destination,HZ,master())
    print(destination)
