#!/usr/bin/env python3
"""Generate MP3 audio for every item and dialogue line with edge-tts.

Normal speed for everything, a slow version (-35%) for phrases and dialogue
lines.  Skips files that already exist, so it is safe to re-run.
"""
import asyncio
import json
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public"
VOICE = "zh-CN-XiaoxiaoNeural"
SLOW = "-35%"
CONC = 8


def jobs():
    for f in sorted((ROOT / "src" / "content").glob("unit-*.json")):
        u = json.loads(f.read_text(encoding="utf-8"))
        objs = u["items"] + [l for d in u["dialogues"] for l in d["lines"]]
        for o in objs:
            yield o["tts"], o["audio"], "+0%"
            if o.get("audio_slow"):
                yield o["tts"], o["audio_slow"], SLOW
    surv = ROOT / "src" / "content" / "survival.json"
    for c in json.loads(surv.read_text(encoding="utf-8"))["cards"]:
        yield c["hanzi"].rstrip(":："), f"audio/{c['id']}.mp3", "-10%"


MANIFEST = OUT / "audio" / "manifest.json"
manifest = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}


async def one(sem, text, rel, rate, stats):
    path = OUT / rel
    key = f"{text}|{rate}"
    if path.exists() and path.stat().st_size > 1000 and manifest.get(rel) == key:
        stats["skip"] += 1
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    async with sem:
        for attempt in range(4):
            try:
                await edge_tts.Communicate(text, VOICE, rate=rate).save(str(path))
                if path.stat().st_size > 1000:
                    manifest[rel] = key
                    stats["ok"] += 1
                    return
            except Exception as e:  # noqa: BLE001
                err = e
                await asyncio.sleep(2 * (attempt + 1))
        stats["fail"].append(f"{rel}: {err if 'err' in dir() else 'small file'}")


async def main():
    stats = {"ok": 0, "skip": 0, "fail": []}
    sem = asyncio.Semaphore(CONC)
    js = list(jobs())
    print(f"{len(js)} audio files", flush=True)
    await asyncio.gather(*(one(sem, *j, stats) for j in js))
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=0))
    print(f"generated {stats['ok']}, skipped {stats['skip']}, failed {len(stats['fail'])}")
    for f in stats["fail"][:20]:
        print("FAIL", f)
    sys.exit(1 if stats["fail"] else 0)


asyncio.run(main())
