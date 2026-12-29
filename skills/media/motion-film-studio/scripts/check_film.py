#!/usr/bin/env python3
"""check_film.py <film.mp4> <seconds> [--cuts 1.0,2.5] [--sheet sheet.jpg]  Technical checks on a finished film."""
import argparse,json,subprocess as S,re,sys,numpy as np
a=argparse.ArgumentParser(); a.add_argument("film"); a.add_argument("seconds",type=float); a.add_argument("--cuts",default=""); a.add_argument("--sheet"); a=a.parse_args(); bad=[]
v=json.loads(S.check_output(["ffprobe","-v","error","-count_packets","-show_streams","-of","json",a.film]))["streams"]; vs=[s for s in v if s["codec_type"]=="video"][0]; n=int(vs["nb_read_packets"])
print(vs["codec_name"],vs["width"],"x",vs["height"],vs["r_frame_rate"],n,"frames",vs["pix_fmt"])
if n!=round(a.seconds*60): bad.append(f"expected {round(a.seconds*60)} frames")
if not any(s["codec_type"]=="audio" for s in v): bad.append("no audio track")
raw=S.run(["ffmpeg","-v","error","-i",a.film,"-vf","scale=160:90,format=gray","-f","rawvideo","-"],capture_output=True).stdout; f=np.frombuffer(raw,np.uint8).reshape(-1,90,160).astype(float)
d=np.abs(np.diff(f,axis=0)).mean((1,2)); cuts=[float(x) for x in a.cuts.split(",") if x]
fl=[i/60 for i in range(1,len(f)-1) if d[i-1]>18 and d[i]>18 and np.abs(f[i+1]-f[i-1]).mean()<6]; ju=[(i+1)/60 for i in range(2,len(d)-2) if d[i]>22 and d[i]>4*max(d[i-2],d[i-1],d[i+1],d[i+2],1)]; un=[j for j in ju if all(abs(j-c)>.03 for c in cuts)]
run=best=at=0
for i,x in enumerate(d):
    run=run+1 if x<.02 else 0
    if run>best: best,at=run,(i-run+1)/60
print("one-frame flashes:",[round(x,2) for x in fl] or "none"); print("hard cuts found:",[round(x,2) for x in ju] or "none"); print(f"longest still stretch: {best/60:.2f} s from {at:.2f}")
if fl: bad.append("one-frame flash")
if cuts and un: bad.append("cuts not in the storyboard: "+str([round(x,2) for x in un]))
e=S.run(["ffmpeg","-hide_banner","-i",a.film,"-af","ebur128=peak=true","-f","null","-"],capture_output=True,text=True).stderr; I=float(re.findall(r"I:\s+(-?[\d.]+|-inf) LUFS",e)[-1]); P=float(re.findall(r"Peak:\s+(-?[\d.]+|-inf)",e)[-1]); print(f"loudness {I} LUFS, true peak {P} dB")
if abs(I+14)>1: bad.append("loudness is not near -14 LUFS")
if P>-1: bad.append("true peak above -1 dB")
if a.sheet: S.run(["ffmpeg","-v","error","-y","-i",a.film,"-vf",f"fps={12/a.seconds},scale=480:-2,tile=4x3","-frames:v","1",a.sheet])
print("FAIL: "+"; ".join(bad) if bad else "PASS"); sys.exit(bool(bad))
