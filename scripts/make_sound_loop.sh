#!/bin/bash
# 用法：proc.sh 输入 输出名 目标响度LUFS 掐头秒 掐尾秒 交叉淡化秒
in=$1; name=$2; lufs=$3; head=$4; tail=$5; xf=$6
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$in")
end=$(python3 -c "print($d-$tail)")
ffmpeg -v error -y -ss $head -to $end -i "$in" -ac 2 -ar 44100 -af "loudnorm=I=$lufs:TP=-2:LRA=11" /tmp/n_$name.wav
L=$(ffprobe -v error -show_entries format=duration -of csv=p=0 /tmp/n_$name.wav)
# 无缝循环：把开头 xf 秒和结尾 xf 秒交叉叠在一起
ffmpeg -v error -y -i /tmp/n_$name.wav -i /tmp/n_$name.wav -filter_complex "[1]atrim=0:$xf,asetpts=N/SR/TB[h];[0]atrim=$xf,asetpts=N/SR/TB[b];[b][h]acrossfade=d=$xf:c1=tri:c2=tri[o]" -map "[o]" -c:a libmp3lame -b:a 96k out/$name.mp3
echo "$name $(ffprobe -v error -show_entries format=duration -of csv=p=0 out/$name.mp3)s $(du -h out/$name.mp3 | cut -f1)"
