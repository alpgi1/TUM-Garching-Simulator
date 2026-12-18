"""Frame-accurate edit list shared by the card renderer, audio mixer and encoder."""
FPS = 24
RATE = 48000
SHOTS = [
    ('metro', 114), ('swing', 143), ('hall', 57), ('coffee', 57), ('door', 28),
    ('lab', 48), ('exam', 96), ('auditorium', 100), ('slide', 132),
    ('bike', 132), ('sky', 119), ('title', 114),
]
START = {}
COUNT = 0
for name, frames in SHOTS:
    START[name] = COUNT / FPS
    COUNT += frames
DURATION = COUNT / FPS
if __name__ == '__main__':
    for name, length in SHOTS:
        print(f'{name:14} {START[name]:6.3f} s   {length:3} frames')
    print(f'{COUNT} frames, {DURATION} s')
