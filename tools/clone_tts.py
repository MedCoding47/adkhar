"""Speak lines in the reference voice with Chatterbox Multilingual (MIT).

Runs inside tools/.venv-voice (Python 3.11, torch 2.6). Called by story.py:
  tools/.venv-voice/Scripts/python.exe tools/clone_tts.py jobs.json
jobs.json = {"ref": "<reference wav>", "exaggeration": 0.4, "cfg": 0.35,
             "jobs": [{"text": "...", "out": "<wav path>"}, ...]}
Only jobs whose output file is missing are generated (cache).
"""
import json, pathlib, sys

import torch
import torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

spec = json.loads(pathlib.Path(sys.argv[1]).read_text("utf-8"))
todo = [j for j in spec["jobs"] if not pathlib.Path(j["out"]).exists()]
if not todo:
    print("cache: nothing to generate")
    sys.exit(0)

torch.manual_seed(spec.get("seed", 7))
model = ChatterboxMultilingualTTS.from_pretrained(device="cpu")
for n, j in enumerate(todo, 1):
    wav = model.generate(
        j["text"],
        language_id="ar",
        audio_prompt_path=spec["ref"],
        exaggeration=spec.get("exaggeration", 0.4),
        cfg_weight=spec.get("cfg", 0.35),
    )
    ta.save(j["out"], wav, model.sr)
    print(f"[{n}/{len(todo)}] {pathlib.Path(j['out']).name}", flush=True)
