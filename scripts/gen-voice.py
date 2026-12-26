#!/usr/bin/env python3
"""Pre-render the spoken prompts to public/voice/*.mp3 with VoiceStudio's OmniVoice engine.

The game plays these clips when the browser has no Serbian Web Speech voice
(e.g. Chromium on Linux). Keep the prompt texts in sync with makeRound() in src/Stage.tsx.

Setup (once), outside this repo:
    git clone --depth 1 https://github.com/rajilesh/VoiceStudio.git
    uv venv --python 3.11 venv
    uv pip install --python venv/bin/python --index-url https://download.pytorch.org/whl/cpu torch torchaudio
    uv pip install --python venv/bin/python "transformers>=5.25.0" accelerate numpy soundfile pydub

Run (needs ffmpeg; the first run downloads the k2-fsa/OmniVoice weights, ~2+ GB):
    VOICESTUDIO_DIR=/path/to/VoiceStudio /path/to/venv/bin/python scripts/gen-voice.py [name ...]

With no names every clip is rendered; pass names (e.g. letter-05 count) to redo only those.
Note: the OmniVoice weights are CC-BY-NC (non-commercial).
"""
import json, os, pathlib, subprocess, sys, tempfile

sys.path.insert(0, os.environ['VOICESTUDIO_DIR'])
import torch  # noqa: E402
from omnivoice.models.omnivoice import OmniVoice  # noqa: E402
from omnivoice.utils.audio import save_audio  # noqa: E402

LETTERS = list('АБВГДЂЕЖЗИЈКЛЉМНЊОПРСТЋУФХЦЧЏШ')
NUM_WORDS = ['нула', 'један', 'два', 'три', 'четири', 'пет', 'шест', 'седам', 'осам', 'девет', 'десет']
VOICE = 'female, young adult, high pitch'
SEED = 7
# One designed clip sets the voice; every prompt is then cloned from it so they all match.
REF_TEXT = 'Здраво! Хајде да се играмо заједно. Колико јабука видиш на столу?'

prompts = {f'letter-{i:02d}': f'Напиши {l}' for i, l in enumerate(LETTERS)}
prompts['count'] = 'Колико их је?'
for a in range(1, 5):
    for b in range(1, 6 - a):
        prompts[f'add-{a}-{b}'] = f'{NUM_WORDS[a]} плус {NUM_WORDS[b]}. Колико их је сада?'

only = sys.argv[1:]
unknown = [n for n in only if n not in prompts]
assert not unknown, f'unknown clip names: {unknown}'

out = pathlib.Path(__file__).resolve().parent.parent / 'public' / 'voice'
out.mkdir(parents=True, exist_ok=True)
ref = out / 'reference.wav'

torch.set_num_threads(os.cpu_count() or 4)
model = OmniVoice.from_pretrained('k2-fsa/OmniVoice', device_map='cpu', dtype=torch.float32, allow_tokenizer_fallback=True)
sr = model.sampling_rate

if not ref.exists():
    audio = model.generate(text=REF_TEXT, language='sr', instruct=VOICE, seed=SEED)[0]
    save_audio(str(ref), audio, sr)
    print(f'voice reference → {ref}', flush=True)

with tempfile.TemporaryDirectory() as tmp:
    for name, text in prompts.items():
        if only and name not in only:
            continue
        audio = model.generate(text=text, language='sr', ref_audio=str(ref), ref_text=REF_TEXT, seed=SEED)[0]
        wav = pathlib.Path(tmp) / f'{name}.wav'
        save_audio(str(wav), audio, sr)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', str(wav), '-ac', '1',
                        '-af', 'loudnorm=I=-16:TP=-1.5', '-ar', '44100',
                        '-codec:a', 'libmp3lame', '-q:a', '4', str(out / f'{name}.mp3')], check=True)
        print(f'{name}: {text}', flush=True)

manifest = {text: f'{name}.mp3' for name, text in prompts.items()}
(out / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print(f'done → {out}')
