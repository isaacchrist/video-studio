"""Record lines in a cloned voice, locally (OmniVoice). Cached and resumable.

  python3 scripts/voice-clone.py LINES.json OUT_DIR

LINES.json is a list of objects with a "text" field (other fields are kept). Each line is saved
as OUT_DIR/lines/<hash>.wav, where the hash covers (text, speed, reference text), so after a script
edit only changed lines are re-recorded. OUT_DIR/manifest.json lists every line in order with its
"file" (relative to OUT_DIR) and "speed". Safe to stop and re-run at any time.

Environment:
  VOICE=founder      voice folder under public/voices/ (ref.wav + ref.txt, about 10 s of clean speech)
  SPEED=1.4          speaking pace the voice is recorded at (speed it up later with ffmpeg atempo)
  ENGINE=gpu         gpu: omnivoice.cpp on the Intel GPU (Vulkan, about 4x faster than cpu)
                     cpu: PyTorch, needs Voice Studio's venv python (see skills/cloned-voice/SKILL.md);
                     a cpu worker runs alongside a gpu one, from the last line backwards
  STEPS=16           diffusion steps (16 sounded the same as the default 32, twice as fast)
"""
import hashlib, json, os, subprocess, sys, time

ROOT = os.path.expanduser("~/video-studio")
VOICE = os.environ.get("VOICE", "founder")
REF = f"{ROOT}/public/voices/{VOICE}/ref.wav"
REF_TEXT = open(f"{ROOT}/public/voices/{VOICE}/ref.txt").read().strip()
SPEED = float(os.environ.get("SPEED", "1.4"))
STEPS = int(os.environ.get("STEPS", "16"))
ENGINE = os.environ.get("ENGINE", "gpu")
WPS = 2.4 * SPEED / 1.4  # words per second at this pace (2.4 at 1.4x, measured); sets the gpu engine's duration
TTS_BIN = os.path.expanduser("~/tools/omnivoice.cpp/build-vulkan/omnivoice-tts")
GGUF = os.path.expanduser("~/.cache/huggingface/hub/models--Serveurperso--OmniVoice-GGUF/snapshots/361609388ae572a820d085185bbbe2a2aac4b30e")


def key(text):
    return hashlib.sha1(f"{text}|{SPEED}|{REF_TEXT}".encode()).hexdigest()[:12]


def main():
    lines = json.load(open(sys.argv[1]))
    out = sys.argv[2]
    d = f"{out}/lines"
    os.makedirs(d, exist_ok=True)
    wav = lambda t: f"{d}/{key(t)}.wav"
    man = [{**x, "file": f"lines/{key(x['text'])}.wav", "speed": SPEED} for x in lines]
    json.dump(man, open(f"{out}/manifest.json", "w"), indent=1)
    todo = [x["text"] for x in lines if not os.path.exists(wav(x["text"]))]
    if ENGINE == "cpu":
        todo.reverse()
    print(f"{len(lines)} lines, {len(todo)} to record ({ENGINE})", flush=True)

    def claim(t):  # one .lock per line, so a gpu and a cpu worker can share the job
        if os.path.exists(wav(t)):
            return False
        try:
            os.close(os.open(f"{d}/{key(t)}.lock", os.O_CREAT | os.O_EXCL))
            return True
        except FileExistsError:
            return False

    def release(t):
        if os.path.exists(f"{d}/{key(t)}.lock"):
            os.remove(f"{d}/{key(t)}.lock")

    if ENGINE == "cpu" and todo:
        import torch, torchaudio
        from omnivoice.models.omnivoice import OmniVoice
        m = OmniVoice.from_pretrained("k2-fsa/OmniVoice", device_map="cpu", dtype=torch.float32)
        prompt = m.create_voice_clone_prompt(ref_audio=REF, ref_text=REF_TEXT)
    ref_txt = f"{d}/ref.txt"
    open(ref_txt, "w").write(REF_TEXT)
    for n, t in enumerate(todo, 1):
        if not claim(t):
            continue
        t0, tmp = time.time(), f"{d}/{key(t)}.tmp.wav"
        try:
            if ENGINE == "cpu":
                a = m.generate(text=t, language="English", voice_clone_prompt=prompt, speed=SPEED, num_step=STEPS)
                w = torch.as_tensor(a[0] if isinstance(a, list) else a)
                torchaudio.save(tmp, (w if w.dim() == 2 else w.unsqueeze(0)).cpu().float(), 24000)
            else:
                cmd = [TTS_BIN, "--model", f"{GGUF}/omnivoice-base-Q8_0.gguf", "--codec", f"{GGUF}/omnivoice-tokenizer-Q8_0.gguf",
                       "--ref-wav", REF, "--ref-text", ref_txt, "--lang", "English",
                       "--duration", str(round(len(t.split()) / WPS, 2)), "-o", tmp]
                for attempt in range(3):  # the GPU can drop out, e.g. after the laptop sleeps
                    r = subprocess.run(cmd, input=t.encode(), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                       env={**os.environ, "OMNIVOICE_STEPS": str(STEPS)})
                    if r.returncode == 0:
                        break
                    time.sleep(10)
                else:
                    print(f"  gave up on: {t[:50]}... (re-run to retry)", flush=True)
                    continue
            os.replace(tmp, wav(t))
            print(f"[{ENGINE} {n}/{len(todo)}] {round(time.time() - t0)}s: {t[:50]}...", flush=True)
        finally:
            release(t)
    missing = sum(not os.path.exists(wav(x["text"])) for x in lines)
    print("all lines recorded" if not missing else f"{missing} lines still missing (other worker, or failures)", flush=True)


if __name__ == "__main__":
    main()
