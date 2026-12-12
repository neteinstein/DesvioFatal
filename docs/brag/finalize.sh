#!/bin/bash
# Turns rendered frames into the deliverables: the poster (t = 5.5 s, the title over the labyrinth) baked in as
# frame 0, the MP4 with music, and the README's autoplay GIF (English only). Usage: finalize.sh brag|brag-pt
set -e
cd "$(dirname "$0")"
n=$1; d=work/frames-$n
POSTER=0165
cp $d/0000.png work/f0-$n.png
cp $d/$POSTER.png $d/0000.png
ffmpeg -loglevel error -y -i $d/$POSTER.png -q:v 2 $n.jpg
ffmpeg -loglevel error -y -framerate 30 -i $d/%04d.png -i work/music.wav -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p \
  -r 30 -c:a aac -b:a 192k -t 25 -movflags +faststart $n.mp4
[ "$n" = brag ] && ffmpeg -loglevel error -y -framerate 30 -i $d/%04d.png -vf "fps=10,scale=640:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=5:diff_mode=rectangle" -loop 0 $n.gif
cp work/f0-$n.png $d/0000.png
echo "$n.mp4: $(ffprobe -v error -count_frames -select_streams v -show_entries stream=width,height,nb_read_frames -of csv=p=0 $n.mp4) $(du -h $n.mp4 | cut -f1)"
[ "$n" = brag ] && echo "$n.gif: $(du -h $n.gif | cut -f1)"; true
