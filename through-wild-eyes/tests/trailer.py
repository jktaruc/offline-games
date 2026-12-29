"""Edit the silent, fixed-step footage from tests/views.py --video. No outside media."""
from pathlib import Path
import subprocess, sys

game = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1]).resolve()
dest = game / "docs" / "beta-scenes" / "through-wild-eyes.mp4"
caption = game.parent / "wild-parramatta-park" / "barlow.ttf"
titles = Path("/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf")
assert caption.exists() and titles.exists()
inputs, edits = [], []
for i, (key, label, action) in enumerate([
        ("cockatoo", "Cockatoo", "ABOVE THE CANOPY"),
        ("fox", "Flying Fox", "OUT AT DUSK"),
        ("duck", "Duck", "IN YOUR WAKE")]):
    inputs.extend(["-i", str(source / (key+".mp4"))])
    edits.append(
        f"[{i}:v]setpts=PTS-STARTPTS,"
        "drawbox=x=0:y=340:w=305:h=94:c=0x102338@0.83:t=fill:enable='lt(t,2.8)',"
        "drawbox=x=0:y=340:w=5:h=94:c=0xffd577:t=fill:enable='lt(t,2.8)',"
        f"drawtext=fontfile={caption}:text='{action}':fontsize=17:fontcolor=0xffd577:"
        "x=25:y=357:enable='lt(t,2.8)',"
        f"drawtext=fontfile={titles}:text='{label}':fontsize=39:fontcolor=white:"
        "x=24:y=380:enable='lt(t,2.8)',"
        f"fade=in:d=0.3,fade=out:st=11:d=0.33[v{i}]"
    )
edits.append(
    "color=c=0x102338:size=864x486:rate=12:duration=3,"
    f"drawtext=fontfile={caption}:text='R O N I N   L A B':fontsize=20:fontcolor=0xffd577:"
    "x=(w-text_w)/2:y=158,"
    f"drawtext=fontfile={titles}:text='Through Wild Eyes':fontsize=61:fontcolor=white:"
    "x=(w-text_w)/2:y=205,"
    f"drawtext=fontfile={caption}:text='ONE PARK.   MANY LIVES.':fontsize=23:fontcolor=0xffd577:"
    "x=(w-text_w)/2:y=299,fade=in:d=0.25,fade=out:st=2.6:d=0.4[end]"
)
edits.append("[v0][v1][v2][end]concat=n=4:v=1:a=0[montage]")
subprocess.run(["ffmpeg","-loglevel","error","-y",*inputs,"-filter_complex",";".join(edits),
    "-map","[montage]","-an","-c:v","libx264","-threads","2","-crf","24","-pix_fmt","yuv420p",
    "-movflags","+faststart",str(dest)],check=True)
