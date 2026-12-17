"""Assemble the trailer. The shot checks run before starting the encoder."""
from pathlib import Path
import subprocess as sp
import sys
import json
import wave

timeline = [('swing', 120), ('lab', 48), ('exam', 96), ('slide', 132),
            ('bike', 132), ('title', 48)]
root, sound, output = map(Path, sys.argv[1:4])
quality = ['-crf', '15'] if '--master' in sys.argv else ['-crf', '18', '-maxrate', '9M', '-bufsize', '12M']
frames = [root / shot / f'{n:04}.jpg' for shot, count in timeline for n in range(count)]
for f in frames:
    if not f.exists() or f.stat().st_size < 5000:
        raise ValueError(f'Bad or missing frame {f}')
with wave.open(str(sound), 'rb') as wav:
    assert wav.getnchannels() == 2 and wav.getframerate() == 48000
    assert wav.getnframes() == 2000 * len(frames) == 1152000

output.parent.mkdir(exist_ok=True, parents=True)
# Chromium emits full-range BT.601 JPEGs. Convert the matrix as well as range.
grade = ('scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,'
         'format=yuv420p,eq=contrast=1.032:brightness=0.005:saturation=1.044,'
         "vignette=angle=PI/6:enable='lt(n,168)+between(n,264,527)'")
cmd = ['ffmpeg', '-xerror', '-loglevel', 'error', '-y', '-framerate', '24',
       '-f', 'mjpeg', '-i', 'pipe:0', '-i', str(sound), '-vf', grade,
       '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
       '-c:v', 'libx264', '-preset', 'medium', *quality, '-threads', '4',
       '-g', '48', '-force_key_frames', '5,7,11,16.5,22',
       '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart',
       '-metadata', 'title=Garching Campus Simulator · Between lectures',
       '-metadata', 'comment=In-engine cinematic. Original score. Map data credits in film.',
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
assert video['r_frame_rate'] == '24/1' and int(video['nb_read_frames']) == len(frames)
assert video['width'] == 1280 and video['height'] == 720
assert audio['codec_name'] == 'aac' and audio['channels'] == 2
assert float(video['duration']) == float(audio['duration']) == 24
sp.run(['ffmpeg', '-loglevel', 'error', '-xerror', '-i', str(output), '-f', 'null', '-'], check=True)
print(f'Verified {len(frames)} frames and stereo audio · {output.stat().st_size:,} bytes')
