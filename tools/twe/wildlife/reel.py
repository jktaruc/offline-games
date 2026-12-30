"""Encode the silent matched footage from wildlife-motion.cjs. Requires FFmpeg."""
import argparse
import json
from pathlib import Path
import subprocess

NAMES = {
    'flyingfox': 'Grey-headed flying fox',
    'cockatoo': 'Sulphur-crested cockatoo',
    'duck': 'Pacific black duck',
    'ibis': 'Australian white ibis',
    'possum': 'Common brushtail possum',
    'waterdragon': 'Eastern water dragon',
    'kookaburra': 'Laughing kookaburra',
    'duckling': 'Duckling',
    'chicks': 'Cockatoo chicks',
    'nest': 'Kookaburra chicks',
    'dog': 'Walker’s dog',
    'colony': 'Roosting colony',
    'flyout': 'Fly-out group',
    'beetle': 'Beetle',
    'grasshopper': 'Grasshopper',
    'skink': 'Skink',
    'worm': 'Worm',
}


def caption(text, x, y, size, colour='0xe9f3e4', condition=''):
    return (f"drawtext=font='DejaVu Sans':text='{text}':x={x}:y={y}:"
            f"fontsize={size}:fontcolor={colour}" + condition)


def encode(frames, dest):
    (dest / 'clips').mkdir(parents=True, exist_ok=True)
    playlist = []
    for seq in json.loads((frames / 'clips.json').read_text()):
        key = seq['key']
        name = NAMES[key.removesuffix('NPC')] + (' · NPC' if key.endswith('NPC') else '')
        fps = int(seq['fps'])
        assert fps * len(seq['actions']) == seq['length']
        filters = [
            'drawbox=x=479:y=0:w=2:h=480:color=0x495e58:t=fill',
            caption('ORIGINAL', 20, 19, 16, '0x213630'),
            caption('REVISED', 500, 19, 16, '0x213630'),
            caption(name, 24, 500, 23),
        ]
        for i, action in enumerate(seq['actions']):
            if not action.isalpha():
                raise ValueError(action)
            filters.append(caption(action, 'w-text_w-24', 500, 22, '0xe7c993',
                                   f":enable='gte(t,{i})*lt(t,{i+1})'"))
        graph = (f'color=c=0xb9c9c3:s=960x480:r={fps}[bg];'
                 '[bg][0:v]overlay=shortest=1:format=auto,pad=960:544:0:0:color=0x10231f,'
                 + ','.join(filters))
        target = dest / 'clips' / (key + '.mp4')
        subprocess.run([
            'ffmpeg', '-nostdin', '-y', '-hide_banner', '-loglevel', 'error',
            '-threads', '1', '-filter_complex_threads', '1', '-framerate', str(fps),
            '-i', str(frames / key / '%03d.png'), '-frames:v', str(seq['length']),
            '-filter_complex', graph, '-an', '-c:v', 'libx264', '-threads', '2',
            '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p',
            '-movflags', 'faststart', str(target),
        ], check=True)
        count = subprocess.check_output([
            'ffprobe', '-v', 'error', '-select_streams', 'v:0',
            '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', str(target),
        ])
        if int(count) != seq['length']:
            raise ValueError(f'Incomplete clip for {name}')
        playlist.append(f"file 'clips/{target.name}'")
    (dest / 'segments.txt').write_text('\n'.join(playlist) + '\n')
    subprocess.run([
        'ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-f', 'concat', '-i',
        'segments.txt', '-c', 'copy', '-movflags', 'faststart', 'motion.mp4',
    ], cwd=dest, check=True)
    print('Encoded', len(playlist), 'comparisons into', dest / 'motion.mp4')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('frames', type=Path)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    encode(args.frames, args.destination)
