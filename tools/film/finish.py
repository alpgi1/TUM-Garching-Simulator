"""Assemble the trailer. The shot checks run before starting the encoder."""
from pathlib import Path
import subprocess as sp
import sys
import json
import wave

from cut import COUNT, DURATION, FPS, RATE, SHOTS, START

root, sound, output = map(Path, sys.argv[1:4])
quality = ['-crf', '15'] if '--master' in sys.argv else ['-crf', '18', '-maxrate', '9M', '-bufsize', '12M']
frames = [root / shot / f'{n:04}.jpg' for shot, count in SHOTS for n in range(count)]
for f in frames:
    if not f.exists() or f.stat().st_size < 5000:
        raise ValueError(f'Bad or missing frame {f}')
with wave.open(str(sound), 'rb') as wav:
    assert wav.getnchannels() == 2 and wav.getframerate() == RATE
    assert wav.getnframes() == COUNT * (RATE // FPS)
    assert len(frames) == COUNT

output.parent.mkdir(exist_ok=True, parents=True)
# Include both shot boundaries and cuts within continuous simulations.
cuts = set(START.values()) - {0}
for shot, offsets in [('metro', [57]), ('auditorium', [43]), ('slide', [59, 98]), ('bike', [51, 96])]:
    cuts.update(START[shot] + frame / FPS for frame in offsets)
keyframes = ','.join(f'{at:.6f}' for at in sorted(cuts))
exam, hall, title = (round(START[name] * FPS) for name in ('exam', 'auditorium', 'title'))
# Chromium emits full-range BT.601 JPEGs. Convert the matrix as well as range.
grade = ('scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,'
         'format=yuv420p,eq=contrast=1.032:brightness=0.005:saturation=1.044,'
         f"vignette=angle=PI/6:enable='lt(n,{exam})+between(n,{hall},{title-1})'")
cmd = ['ffmpeg', '-xerror', '-loglevel', 'error', '-y', '-framerate', str(FPS),
       '-f', 'mjpeg', '-i', 'pipe:0', '-i', str(sound), '-vf', grade,
       '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
       '-c:v', 'libx264', '-preset', 'medium', *quality, '-threads', '4',
       '-g', str(2 * FPS), '-force_key_frames', keyframes,
       '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart',
       '-metadata', 'title=Garching Campus Simulator · Between lectures (extended cut)',
       '-metadata', 'comment=Funkorama by Kevin MacLeod (incompetech.com) · CC BY 4.0 '
       'https://creativecommons.org/licenses/by/4.0/ · Excerpt faded and mixed with game sounds. '
       'https://incompetech.com/music/royalty-free/mp3-royaltyfree/Funkorama.mp3',
       str(output)]
with sp.Popen(cmd, stdin=sp.PIPE) as encoder:
    for frame in frames:
        encoder.stdin.write(frame.read_bytes())
    encoder.stdin.close()
    if encoder.wait():
        raise sp.CalledProcessError(encoder.returncode, cmd)

info = json.loads(sp.check_output(['ffprobe', '-v', 'error', '-count_frames',
    '-show_streams', '-of', 'json', str(output)]))
video, audio = info['streams']
assert video['codec_name'] == 'h264' and video['pix_fmt'] == 'yuv420p'
assert video['r_frame_rate'] == f'{FPS}/1' and int(video['nb_read_frames']) == len(frames)
assert video['width'] == 1280 and video['height'] == 720
assert audio['codec_name'] == 'aac' and audio['channels'] == 2
assert int(audio['sample_rate']) == RATE
assert float(video['duration']) == DURATION
assert abs(float(audio['duration']) - DURATION) <= 1024 / RATE
sp.run(['ffmpeg', '-loglevel', 'error', '-xerror', '-i', str(output), '-f', 'null', '-'], check=True)
print(f'Verified {len(frames)} frames and stereo audio · {output.stat().st_size:,} bytes')
