#!/bin/bash
# gabung semua segmen + audio -> dahyast.mp4
cd "$(dirname "$0")"; python3 -c "
from timeline import TL
open('seg/list.txt','w').write(''.join(f\"file '{n}.mp4'\n\" for n,*_ in TL))"
ffmpeg -v error -y -f concat -safe 0 -i seg/list.txt -i audio/mix.wav -map 0:v -map 1:a -c:v libx264 -preset ${P:-medium} -crf ${Q:-22} -maxrate 6M -bufsize 12M -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart -t 300 dahyast.mp4
ffprobe -v error -show_entries format=duration,size:stream=codec_name,width,height,nb_frames -of csv=p=0 dahyast.mp4
