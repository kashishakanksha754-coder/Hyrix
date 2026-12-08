import json, subprocess, sys, os, platform
root = "/Users/kashish/hyrix new website -ak"
nm = root + "/production/tools/node_modules"
FF = nm + "/ffmpeg-static/ffmpeg"
FP = nm + "/ffprobe-static/bin/darwin/%s/ffprobe" % ("x64" if platform.machine()=="x86_64" else platform.machine())
S = sys.argv[1]; OUT = root + "/site/assets/audio"
TRIM = ("silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08,areverse,"
        "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08,areverse")
def measure(src, pre, I, LRA):
    r = subprocess.run([FF,"-hide_banner","-i",src,"-af",pre+",loudnorm=I=%s:TP=-1.5:LRA=%s:print_format=json"%(I,LRA),"-f","null","-"],capture_output=True,text=True).stderr
    return json.loads(r[r.rindex("{"):r.rindex("}")+1])
def norm(src, dst, pre, I, LRA, ch, post=""):
    m = measure(src, pre, I, LRA)
    ln = ("loudnorm=I=%s:TP=-1.5:LRA=%s:measured_I=%s:measured_TP=%s:measured_LRA=%s:measured_thresh=%s:offset=%s:linear=true"
          % (I, LRA, m["input_i"], m["input_tp"], m["input_lra"], m["input_thresh"], m["target_offset"]))
    af = pre + "," + ln + (","+post if post else "")
    subprocess.run([FF,"-hide_banner","-loglevel","error","-y","-i",src,"-af",af,"-ar","44100","-ac",str(ch),"-c:a","libmp3lame","-b:a","128k",dst],check=True)
def dur(p):
    return round(float(subprocess.run([FP,"-v","error","-show_entries","format=duration","-of","csv=p=0",p],capture_output=True,text=True).stdout),2)
vo = ["problem","read","prescreen","assess","interview","offer","finale"]
for n in vo: norm(S+"/raw/vo-%s.mp3"%n, OUT+"/vo-%s.mp3"%n, TRIM, -16, 11, 1)
for i in range(1,8): norm(S+"/raw/sample-%d.mp3"%i, OUT+"/sample-%d.mp3"%i, TRIM, -16, 11, 1)
# music: trim silence, tail cut at the end of the source, fades applied after normalisation
src = S+"/raw/music-src.mp3"
md = dur(src)
tmp = S+"/raw/music-trim.wav"
subprocess.run([FF,"-hide_banner","-loglevel","error","-y","-i",src,"-af",TRIM,tmp],check=True)
td = dur(tmp)
norm(tmp, OUT+"/music.mp3", "anull", -23, 11, 2, "afade=t=in:d=2,afade=t=out:st=%.2f:d=2" % (td-2))
lines = [("ai","Hi Aanya, I'm HYRIXAI, an AI assistant calling about the Senior Backend Engineer role. Is now a good time for a few quick questions?"),
 ("candidate","Yes, sure, go ahead."),
 ("ai","Great. The role is three days a week from our Bengaluru office. Does that work for you?"),
 ("candidate","Yes, that works for me."),
 ("ai","And how many years have you worked with distributed systems?"),
 ("candidate","About five years, mostly on payments infrastructure."),
 ("ai","Thank you, Aanya. That's everything for now. The hiring team will be in touch soon.")]
man = {"vo": {n: {"src":"assets/audio/vo-%s.mp3"%n, "dur":dur(OUT+"/vo-%s.mp3"%n)} for n in vo},
       "sample": [{"who":w,"text":t,"src":"assets/audio/sample-%d.mp3"%(i+1),"dur":dur(OUT+"/sample-%d.mp3"%(i+1))} for i,(w,t) in enumerate(lines)],
       "music": {"src":"assets/audio/music.mp3","dur":dur(OUT+"/music.mp3")}}
json.dump(man, open(OUT+"/manifest.json","w"), indent=2, ensure_ascii=False)
print(json.dumps(man, ensure_ascii=False))
for f in sorted(os.listdir(OUT)):
    p = OUT+"/"+f
    if f.endswith(".mp3"):
        r = subprocess.run([FF,"-hide_banner","-i",p,"-af","ebur128","-f","null","-"],capture_output=True,text=True).stderr
        I = [l for l in r.splitlines() if l.strip().startswith("I:")][-1].split()[1]
        print(f, dur(p), "LUFS", I, os.path.getsize(p))
