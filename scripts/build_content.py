#!/usr/bin/env python3
"""Build src/content/*.json from content-src/*.txt and validate it.

Checks:
  * duplicate ids / duplicate hanzi
  * every pinyin word splits into valid Mandarin syllables (max one tone mark each)
  * pinyin <-> numeric_pinyin round-trip
  * syllable count and syllables match the dictionary (pypinyin), tone
    differences reported as warnings for human review
Exit code 1 if there is any error.  Use --check to validate without writing.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

from pypinyin import Style, pinyin
from pypinyin.pinyin_dict import pinyin_dict

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "content-src"
OUT = ROOT / "src" / "content"

TONE_MARKS = {
    "ā": ("a", 1), "á": ("a", 2), "ǎ": ("a", 3), "à": ("a", 4),
    "ē": ("e", 1), "é": ("e", 2), "ě": ("e", 3), "è": ("e", 4),
    "ī": ("i", 1), "í": ("i", 2), "ǐ": ("i", 3), "ì": ("i", 4),
    "ō": ("o", 1), "ó": ("o", 2), "ǒ": ("o", 3), "ò": ("o", 4),
    "ū": ("u", 1), "ú": ("u", 2), "ǔ": ("u", 3), "ù": ("u", 4),
    "ǖ": ("v", 1), "ǘ": ("v", 2), "ǚ": ("v", 3), "ǜ": ("v", 4), "ü": ("v", 0),
}
MARK_FOR = {}
for k, (b, t) in TONE_MARKS.items():
    if t:
        MARK_FOR[(b, t)] = k


def strip_tone(s: str) -> str:
    return "".join(TONE_MARKS[c][0] if c in TONE_MARKS else c for c in s)


# all valid toneless syllables, from the pypinyin dictionary
SYLLABLES = set()
for readings in pinyin_dict.values():
    for r in readings.split(","):
        r = unicodedata.normalize("NFC", r)
        SYLLABLES.add(strip_tone(r).lower())
SYLLABLES -= {"", "m", "n", "ng", "hm", "hng"}
SYLLABLES |= {"r"}  # erhua handled separately; kept out of DP below
SYLLABLES.discard("r")
MAXLEN = max(len(s) for s in SYLLABLES)

HAN_RE = re.compile(r"[㐀-鿿]")
ASCII_WORD_RE = re.compile(r"[A-Za-z0-9]+")


def segment(word: str):
    """Split one pinyin word (with tone marks) into syllables.

    Returns list of (toneless, tone) or None.  Erhua 'r' at the end of a
    syllable is kept: ('nar', 3).
    """
    w = word.lower()
    n = len(w)
    best = [None] * (n + 1)
    best[0] = []
    for i in range(n):
        if best[i] is None:
            continue
        for j in range(i + 1, min(n, i + MAXLEN + 1) + 1):
            chunk = w[i:j]
            base = strip_tone(chunk)
            tones = [TONE_MARKS[c][1] for c in chunk if c in TONE_MARKS and TONE_MARKS[c][1]]
            if len(tones) > 1:
                continue
            tone = tones[0] if tones else 5
            cand = None
            if base in SYLLABLES:
                cand = (base, tone)
            elif base.endswith("r") and base[:-1] in SYLLABLES and base != "er" and j == n:
                cand = (base, tone)  # erhua at end of word
            if cand is None:
                continue
            path = best[i] + [cand]
            if best[j] is None or len(path) < len(best[j]):
                best[j] = path
    return best[n]


def tokens(py: str):
    """Pinyin string -> list of words (no punctuation)."""
    py = unicodedata.normalize("NFC", py)
    py = re.sub(r"[,.!?;:\"“”'’…/()·、。,!?]+", " ", py.replace("'", " ").replace("’", " "))
    return [t for t in py.split() if t]


def numeric(py: str, ascii_words):
    out, errs = [], []
    for t in tokens(py):
        if t in ascii_words:
            out.append(t)
            continue
        seg = segment(t)
        if seg is None:
            errs.append(f"cannot split pinyin word '{t}'")
            continue
        out.append("".join(f"{b}{tn}" for b, tn in seg))
    return " ".join(out), errs


def numeric_to_marked(num: str) -> str:
    """Round-trip check: numeric pinyin back to tone marks (toneless compare)."""
    res = []
    for word in num.split():
        res.append(re.sub(r"([a-zv]+?r?)([1-5])", lambda m: m.group(1), word))
    return " ".join(res)


def syllables_of(py: str, ascii_words):
    sy = []
    for t in tokens(py):
        if t in ascii_words:
            continue
        seg = segment(t)
        if seg:
            sy.extend(seg)
    return sy


def dict_readings(hanzi: str):
    chars = HAN_RE.findall(hanzi)
    main = pinyin("".join(chars), style=Style.TONE3, neutral_tone_with_five=True)
    alts = pinyin("".join(chars), style=Style.TONE3, neutral_tone_with_five=True, heteronym=True)
    return chars, [m[0] for m in main], [a for a in alts]


def split_num(r):
    m = re.match(r"([a-zv]+?)([1-5])?$", r.replace("ü", "v"))
    return m.group(1), int(m.group(2) or 5)


def check_against_dict(item, ascii_words):
    """Return (errors, warnings)."""
    errors, warnings = [], []
    hz = item["hanzi"]
    if re.search(r"[0-9]", hz):
        return errors, warnings  # digits read aloud; can't align with dictionary
    chars, main, alts = dict_readings(hz)
    mine = syllables_of(item["pinyin"], ascii_words)
    # erhua: remove 儿 chars that are merged into the previous syllable
    erhua = sum(1 for b, _ in mine if b.endswith("r") and b != "er")
    if erhua:
        keep = []
        skip = erhua
        for idx, c in enumerate(chars):
            if c == "儿" and skip and idx > 0:
                skip -= 1
                continue
            keep.append(idx)
        chars = [chars[i] for i in keep]
        main = [main[i] for i in keep]
        alts = [alts[i] for i in keep]
    if len(chars) != len(mine):
        errors.append(f"{len(chars)} characters but {len(mine)} pinyin syllables")
        return errors, warnings
    for c, m, a, (b, t) in zip(chars, main, alts, mine):
        b0 = b[:-1] if (b.endswith("r") and b != "er") else b
        db, dt = split_num(m)
        alt_pairs = [split_num(x) for x in a]
        if b0 != db:
            if b0 in [x[0] for x in alt_pairs] or (c == "一" and b0 == "yao"):
                warnings.append(f"{c}: '{b0}{t}' uses an alternative reading (dict: {m})")
            else:
                errors.append(f"{c}: pinyin '{b0}{t}' but dictionary says '{m}'")
            continue
        if t != dt:
            if c in "一不":
                continue  # tone sandhi is written on purpose
            if t == 5:
                continue  # neutral tone written on purpose
            if (b0, t) in alt_pairs:
                continue
            warnings.append(f"{c}: tone {t} but dictionary says {m}")
    return errors, warnings


FW = str.maketrans({",": "，", "!": "！", "?": "？", ":": "：", ";": "；"})


def fullwidth(hz: str) -> str:
    """Chinese text uses full-width punctuation; ASCII stays inside Latin words."""
    hz = re.sub(r'"([^"]*)"', r"“\1”", hz)
    return hz.translate(FW)


def tts_text(hanzi: str) -> str:
    t = hanzi.replace("……", "").replace("…", "")
    if " / " in t:
        parts = [p.strip() for p in t.split("/")]
        t = parts[0] if len(set(len(p) for p in parts)) == 1 and parts[0] in ("他",) else ",".join(parts)
    return t.strip() or hanzi


def parse():
    units, errors = [], []
    cur, dlg = None, None
    for f in sorted(SRC.glob("units-*.txt")):
        for ln, raw in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            line = unicodedata.normalize("NFC", raw.rstrip())
            where = f"{f.name}:{ln}"
            if not line or line.startswith("# "):
                continue
            if line.startswith("## "):
                no, title, emoji, city, goal = [x.strip() for x in line[3:].split("|")]
                cur = {"id": f"u{int(no):02d}", "number": int(no), "title": title, "emoji": emoji,
                       "city": city, "goal": goal, "items": [], "dialogues": []}
                units.append(cur)
                dlg = None
                continue
            if line.startswith("@ "):
                dlg = {"id": f"{cur['id']}-d{len(cur['dialogues']) + 1}", "title": line[2:].strip(), "lines": []}
                cur["dialogues"].append(dlg)
                continue
            parts = [x.strip() for x in line.split("|")]
            if dlg is not None and parts[0] in ("A", "Y"):
                if len(parts) != 4:
                    errors.append(f"{where}: dialogue line needs 4 fields")
                    continue
                spk, hz, py, en = parts
                dlg["lines"].append({"id": f"{dlg['id']}-{len(dlg['lines']) + 1}", "speaker": "you" if spk == "Y" else "them",
                                     "hanzi": hz, "pinyin": py, "english": en, "_where": where})
                continue
            if parts[0] in ("w", "p", "s"):
                dlg = None
                while len(parts) < 6:
                    parts.append("")
                if len(parts) > 6:
                    errors.append(f"{where}: too many fields")
                    continue
                typ, hz, py, en, lit, tip = parts
                it = {"id": f"{cur['id']}-{len(cur['items']) + 1:02d}", "hanzi": hz, "pinyin": py,
                      "english": en, "unit": cur["id"],
                      "type": {"w": "word", "p": "phrase", "s": "sign"}[typ], "_where": where}
                if lit:
                    it["literal"] = lit
                if tip:
                    it["tip"] = tip
                cur["items"].append(it)
                continue
            errors.append(f"{where}: cannot parse line: {line[:40]}")
    return units, errors


def main():
    check_only = "--check" in sys.argv
    units, errors = parse()
    warnings = []
    seen_ids, seen_hanzi = set(), {}
    total_items = total_lines = 0
    for u in units:
        for obj in u["items"] + [l for d in u["dialogues"] for l in d["lines"]]:
            where = obj.pop("_where")
            if obj["id"] in seen_ids:
                errors.append(f"{where}: duplicate id {obj['id']}")
            seen_ids.add(obj["id"])
            ascii_words = set(ASCII_WORD_RE.findall(obj["hanzi"]))
            num, errs = numeric(obj["pinyin"], ascii_words)
            obj["numeric_pinyin"] = num
            errors += [f"{where} {obj['id']} {obj['hanzi']}: {e}" for e in errs]
            # round-trip: numeric back to toneless must equal toneless tokens
            toneless = " ".join(strip_tone(t.lower()) if t not in ascii_words else t for t in tokens(obj["pinyin"]))
            if not errs and numeric_to_marked(num) != toneless:
                errors.append(f"{where} {obj['id']}: numeric round-trip mismatch '{num}' vs '{toneless}'")
            e2, w2 = check_against_dict(obj, ascii_words)
            errors += [f"{where} {obj['id']} {obj['hanzi']}: {e}" for e in e2]
            warnings += [f"{where} {obj['id']} {obj['hanzi']} [{obj['pinyin']}]: {w}" for w in w2]
            obj["tts"] = tts_text(obj["hanzi"])
            obj["hanzi"] = fullwidth(obj["hanzi"])
            is_item = "type" in obj
            if is_item:
                total_items += 1
                key = obj["hanzi"]
                if key in seen_hanzi and obj["type"] != "sign":
                    warnings.append(f"{where} {obj['id']}: hanzi '{key}' also in {seen_hanzi[key]}")
                seen_hanzi.setdefault(key, obj["id"])
                obj["audio"] = f"audio/{obj['id']}.mp3"
                if obj["type"] == "phrase":
                    obj["audio_slow"] = f"audio/{obj['id']}-slow.mp3"
            else:
                total_lines += 1
                obj["audio"] = f"audio/{obj['id']}.mp3"
                obj["audio_slow"] = f"audio/{obj['id']}-slow.mp3"
    for w in warnings:
        print("WARN ", w)
    for e in errors:
        print("ERROR", e)
    print(f"\n{len(units)} units, {total_items} items, "
          f"{sum(len(u['dialogues']) for u in units)} dialogues, {total_lines} dialogue lines")
    print(f"{len(errors)} errors, {len(warnings)} warnings")
    if errors:
        sys.exit(1)
    if not check_only:
        OUT.mkdir(parents=True, exist_ok=True)
        for old in OUT.glob("unit-*.json"):
            old.unlink()
        for u in units:
            (OUT / f"unit-{u['number']:02d}.json").write_text(json.dumps(u, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"wrote {len(units)} files to {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
