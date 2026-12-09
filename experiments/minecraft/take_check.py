"""녹음 시드 비교: py -3.12 take_check.py 에피소드.json 출력.mp4 시드들(쉼표) 정규식...
각 시드로 --audio-only 녹음 → 받아쓰기(빠진 말 확인) + 문장 끝 올림(반음, 2 이상이면 표시)."""
import json, re, shutil, subprocess, sys, numpy as np, librosa
from faster_whisper import WhisperModel
ep, out, seeds, *pats = sys.argv[1:]
m = WhisperModel("medium", device="cpu", compute_type="int8")
wav = out[:-4] + ".wav"

def rises(path):
    y, sr = librosa.load(path, sr=16000, mono=True)
    f0, vf, _ = librosa.pyin(y, fmin=70, fmax=350, sr=sr, frame_length=1024, hop_length=256)
    t = np.arange(len(f0)) * 256 / sr
    tl = json.load(open(path[:-4] + ".timeline.json", encoding="utf-8"))
    res = []
    for sc in tl:
        for (txt, st, en), line in zip(sc["subs"], sc["lines"]):
            say = line[1].strip() if len(line) > 1 else ""
            if not say or not say[-1] in ".!?": continue
            e = sc["t0"] + en
            end = f0[(t > e - 0.4) & (t <= e) & vf]; mid = f0[(t > e - 1.1) & (t <= e - 0.4) & vf]
            if len(end) < 3 or len(mid) < 3: continue
            res.append((txt.replace("|", " ")[-8:], round(float(12 * np.log2(np.median(end) / np.median(mid))), 1)))
    return res

for sd in seeds.split(","):
    e = json.load(open(ep, encoding="utf-8")); e["seed"] = int(sd)
    json.dump(e, open(ep, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    subprocess.run([sys.executable, "make.py", ep, out, "--audio-only"], capture_output=True)
    shutil.copy(wav, wav[:-4] + f"_s{sd}.wav"); shutil.copy(wav[:-4] + ".timeline.json", wav[:-4] + f"_s{sd}.timeline.json")
    a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout, dtype=np.float32)
    txt = " ".join(s.text.strip() for s in m.transcribe(a, language="ko", vad_filter=True, initial_prompt="마인크래프트")[0])
    miss = [p for p in pats if not re.search(p, txt)]
    r = rises(wav); up = [x for x in r if x[1] >= 2.0]
    print(f"seed {sd} len {len(a)/16000:.1f} miss {miss} rises {len(up)}/{len(r)} {up}", flush=True)
    print("   ", txt, flush=True)
