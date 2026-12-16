#!/usr/bin/env python3
"""
梦幻儿童乐园 · 角色旁白音频生成（小米 MiMo TTS）

用法（项目根目录）:
  python3 scripts/generate-narration.py --dry-run                # 只统计
  python3 scripts/generate-narration.py --dry-run --show-text    # 看发给模型的指令与文本
  python3 scripts/generate-narration.py --limit 2                # 先试两条
  python3 scripts/generate-narration.py                          # 补全缺失的
  python3 scripts/generate-narration.py --force                  # 全部重做
  python3 scripts/generate-narration.py --groups puzzle_hint_pair,reward_puzzle --force

Key（不会写进代码 / 仓库）:
  · 环境变量 MIMO_API_KEY（逗号或换行分隔）
  · 项目根目录 .env.mimo
  · 同级参考工程 ../honglou-graph/.env.mimo（本项目默认从这里读取）
  · --key-file 额外指定的文件
  sk- 开头走按量付费接口，tp- 开头走 Token Plan 接口；开始前逐个探测，401/402 自动跳过。

设计（参考 honglou-graph/scripts/generate-mimo-v2.py 与 lilyland/scripts/generate-narration.py）:
  · 文案与音色登记在 src/lib/narration-lines.json（唯一事实来源，前端也读它）。
  · 每条文案按指纹命名成 public/narration/<character>_<hash>.mp3；指纹算法与
    src/lib/speech-hash.ts 完全一致（NFKC + 去空白/标点 + 双通道 FNV-1a）。
    改文案 → 新指纹 → 前端自动命中新文件，旧文件自然失效；找不到时退回系统语音。
  · user 消息 = 朗读指令（角色人设 + 儿童旁白要求，模型不会读出来），
    assistant = 待读文本。
  · MiMo 偶发在停顿处生成大段空白，这里做 MPEG-2 帧级静音压缩（--max-pause）。
"""
import argparse
import base64
import concurrent.futures
import json
import os
import re
import sys
import threading
import time
import unicodedata
from datetime import datetime
from pathlib import Path
from urllib import error, request

try:  # 输出重定向到文件时也保持行缓冲，方便实时看进度
    sys.stdout.reconfigure(line_buffering=True)
    sys.stderr.reconfigure(line_buffering=True)
except Exception:
    pass

ROOT_DIR = Path(__file__).resolve().parent.parent
LINES_FILE = ROOT_DIR / "src" / "lib" / "narration-lines.json"
OUT_DIR = ROOT_DIR / "public" / "narration"
MANIFEST_FILE = OUT_DIR / "manifest.json"

PAYG_BASE_URL = "https://api.xiaomimimo.com/v1"
TOKEN_PLAN_BASE_URL = "https://token-plan-cn.xiaomimimo.com/v1"
MODEL = "mimo-v2.5-tts"
MAX_RETRIES = 3
SAVE_EVERY = 20
ANOMALY_RETRIES = 2  # 音频时长异常的额外重试次数（会换一个 Key 重试）


# ─── 指纹（务必与 src/lib/speech-hash.ts 一致） ────────────────────────────────

def speech_hash(text):
    normalized = unicodedata.normalize("NFKC", text or "")
    kept = []
    for ch in normalized:
        if ch.isspace():
            continue
        if unicodedata.category(ch).startswith(("P", "Z")):
            continue
        kept.append(ch)
    h1 = 0x811C9DC5
    h2 = 0xC2B2AE3D
    for ch in kept:
        cp = ord(ch)
        h1 = ((h1 ^ cp) * 0x01000193) & 0xFFFFFFFF
        h2 = ((h2 ^ ((cp + 0x9E3779B9) & 0xFFFFFFFF)) * 0x85EBCA6B) & 0xFFFFFFFF
    return f"{h1:08x}{h2:08x}"


# ─── Key ─────────────────────────────────────────────────────────────────────

def load_keys(extra_files):
    parts = [os.environ.get("MIMO_API_KEY", "")]
    candidates = [ROOT_DIR / ".env.mimo", ROOT_DIR.parent / "honglou-graph" / ".env.mimo", *extra_files]
    for f in candidates:
        p = Path(f).expanduser()
        if p.exists():
            parts.append(p.read_text(encoding="utf-8"))
    seen, keys = set(), []
    for k in re.findall(r"\b(?:sk|tp)-[A-Za-z0-9]{20,}", "\n".join(parts)):
        if k not in seen:
            seen.add(k)
            keys.append(k)
    return keys


def base_url_for(key):
    return TOKEN_PLAN_BASE_URL if key.startswith("tp-") else PAYG_BASE_URL


# ─── 文本与指令 ───────────────────────────────────────────────────────────────

def neutralize_brackets(text):
    """MiMo 会把 ()（）[] 当作风格/音频标签，原文里的括号要先改写成「」。"""
    text = re.sub(r"[（(]([^）)]*)[）)]", r"「\1」", text)
    text = re.sub(r"[\[\]]", "", text)
    text = text.replace("：：", "：")
    return text.strip()


def build_instruction(data, group):
    persona = data["personas"].get(group["character"], "")
    style = data["instruction"]["styles"].get(group.get("style", ""), "")
    return f"{data['instruction']['global']} {persona} {style}".strip()


def split_text(text, max_len=500):
    if len(text) <= max_len:
        return [text]
    chunks, cur = [], ""
    for s in re.split(r"(?<=[。！？；\n])", text):
        if not s.strip():
            continue
        if len(cur) + len(s) > max_len and cur:
            chunks.append(cur)
            cur = ""
        cur += s
    if cur.strip():
        chunks.append(cur)
    return chunks


# ─── 静音压缩 ─────────────────────────────────────────────────────────────────
# MiMo 返回 MPEG-2 Layer III、24 kHz、单声道的 VBR MP3，每帧固定 576 采样 = 24 ms；
# 静音段被编码成 8 kbps 的最小帧。这里把连续静音帧压到 --max-pause 以内。

_MPEG2_BITRATES = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
_MPEG2_RATES = [22050, 24000, 16000]
FRAME_MS = 24


def mp3_frames_vbr(data):
    frames, i, n = [], 0, len(data)
    while i + 4 <= n:
        b1, b2 = data[i + 1], data[i + 2]
        if data[i] == 0xFF and (b1 & 0xE0) == 0xE0 and ((b1 >> 3) & 3) == 2:
            br = _MPEG2_BITRATES[(b2 >> 4) & 15]
            sri = (b2 >> 2) & 3
            if br and sri < 3:
                length = 72 * br * 1000 // _MPEG2_RATES[sri] + ((b2 >> 1) & 1)
                frames.append((i, length, br))
                i += length
                continue
        i += 1
    return frames


def duration_bounds(text):
    """正常 MiMo 朗读约 0.15–0.55 秒/字；给出宽松边界，拦截模型偶发的超长/空音频。"""
    chars = len(re.sub(r"\s+", "", text or ""))
    return 0.35, max(18.0, chars * 0.85 + 4.0)


def duration_is_sane(text, duration):
    lo, hi = duration_bounds(text)
    return lo <= duration <= hi


def compress_silence(data, max_pause_ms, keep_tail=12):
    """返回 (新音频, 原时长秒, 新时长秒)。无法解析时原样返回。"""
    frames = mp3_frames_vbr(data)
    if not frames or max_pause_ms <= 0:
        dur = len(frames) * FRAME_MS / 1000
        return data, dur, dur
    limit = max(keep_tail + 2, round(max_pause_ms / FRAME_MS))
    keep = [True] * len(frames)
    i = 0
    while i < len(frames):
        if frames[i][2] <= 8:
            start = i
            while i < len(frames) and frames[i][2] <= 8:
                i += 1
            if i - start > limit:
                for k in range(start + limit - keep_tail, i - keep_tail):
                    keep[k] = False
        else:
            i += 1
    out = bytearray(data[:frames[0][0]])
    for (off, length, _), k in zip(frames, keep):
        if k:
            out += data[off:off + length]
    return bytes(out), len(frames) * FRAME_MS / 1000, sum(keep) * FRAME_MS / 1000


# ─── 调用 ─────────────────────────────────────────────────────────────────────

class FatalAPIError(Exception):
    """Key 无效或余额不足：继续请求没有意义。"""


def gen_one(text, key, voice, instruction, timeout=120):
    payload = json.dumps({
        "model": MODEL,
        "modalities": ["text", "audio"],
        "audio": {"voice": voice, "format": "mp3"},
        "messages": [
            {"role": "user", "content": instruction},
            {"role": "assistant", "content": text},
        ],
    }).encode("utf-8")
    for attempt in range(MAX_RETRIES + 1):
        req = request.Request(
            f"{base_url_for(key)}/chat/completions", data=payload,
            headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
        )
        try:
            with request.urlopen(req, timeout=timeout) as resp:
                body = json.loads(resp.read())
            if "error" in body:
                raise RuntimeError(str(body["error"])[:200])
            return base64.b64decode(body["choices"][0]["message"]["audio"]["data"])
        except error.HTTPError as e:
            detail = e.read()[:300].decode("utf-8", "ignore")
            if e.code in (401, 402, 403):
                raise FatalAPIError(f"HTTP {e.code}: {detail}")
            if attempt < MAX_RETRIES and (e.code == 429 or e.code >= 500):
                time.sleep(2 ** (attempt + 1))
                continue
            raise RuntimeError(f"HTTP {e.code}: {detail}")
        except (error.URLError, TimeoutError) as e:
            if attempt < MAX_RETRIES:
                time.sleep(2 ** (attempt + 1))
                continue
            raise RuntimeError(f"{type(e).__name__}: {e}")


def check_keys(keys, voice):
    """用一句短文本逐个探测 Key，返回 (可用 Key 列表, [(Key 尾号, 原因)])。"""
    def probe(key):
        try:
            gen_one("测试", key, voice, "朗读", timeout=25)
            return key, None
        except FatalAPIError as e:
            return key, str(e).replace("\n", " ")[:90]
        except Exception as e:
            return key, f"{type(e).__name__}: {str(e)[:80]}"

    good, bad = [], []
    with concurrent.futures.ThreadPoolExecutor(max_workers=max(1, len(keys))) as pool:
        for key, err in pool.map(probe, keys):
            (bad.append((f"{key[:3]}…{key[-6:]}", err)) if err else good.append(key))
    return good, bad


# ─── 清单 ─────────────────────────────────────────────────────────────────────

def load_manifest():
    if MANIFEST_FILE.exists():
        try:
            return json.loads(MANIFEST_FILE.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {
        "model": MODEL, "promptVersion": "", "textHashAlgorithm": "nfkc-strip-punct-fnv1a-64",
        "generatedAt": None, "entries": {},
    }


def save_manifest(data, total):
    data["generatedAt"] = datetime.now().isoformat(timespec="seconds")
    data["entriesCount"] = len(data.get("entries", {}))
    data["totalTexts"] = total
    tmp = MANIFEST_FILE.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    os.replace(tmp, MANIFEST_FILE)


# ─── 主流程 ───────────────────────────────────────────────────────────────────

def main():
    p = argparse.ArgumentParser(description="梦幻儿童乐园角色旁白生成（MiMo TTS，增量）")
    p.add_argument("--groups", help="只生成这些组 id（逗号分隔）")
    p.add_argument("--limit", type=int, default=0, help="最多生成多少条（试听用）")
    p.add_argument("--force", action="store_true", help="忽略已有文件，全部重做")
    p.add_argument("--dry-run", action="store_true", help="只统计，不生成")
    p.add_argument("--show-text", action="store_true", help="配合 --dry-run 打印指令与文本")
    p.add_argument("--max-pause", type=int, default=900, help="静音最长保留毫秒（默认 900；0 不压缩）")
    p.add_argument("--concurrency", type=int, default=0, help="并发数（默认每个可用 Key 2 个）")
    p.add_argument("--skip-key-check", action="store_true", help="跳过开始前的 Key 探测")
    p.add_argument("--key-file", action="append", default=[], help="额外读取 Key 的文件（可多次）")
    args = p.parse_args()

    data = json.loads(LINES_FILE.read_text(encoding="utf-8"))
    voices = data["voices"]
    manifest = load_manifest()
    manifest.setdefault("entries", {})
    manifest["model"] = MODEL
    manifest["promptVersion"] = data.get("promptVersion", "")
    entries = manifest["entries"]

    wanted_groups = None
    if args.groups:
        wanted_groups = {x.strip() for x in args.groups.split(",") if x.strip()}

    all_keys = set()
    for gdef in data["lines"].values():
        for text in gdef.get("texts", []):
            if (text or "").strip():
                all_keys.add(f"{gdef['character']}:{speech_hash(text)}")
    total_texts_all = len(all_keys)

    jobs = []
    seen = {}
    for gid, gdef in data["lines"].items():
        if wanted_groups is not None and gid not in wanted_groups:
            continue
        character = gdef["character"]
        voice = voices[character]
        instruction = build_instruction(data, gdef)
        for text in gdef.get("texts", []):
            if not (text or "").strip():
                continue
            h = speech_hash(text)
            key = f"{character}:{h}"
            fname = f"{character}_{h}.mp3"
            fpath = OUT_DIR / fname
            if key in seen:
                continue
            seen[key] = True
            rec = entries.get(key)
            if not args.force and fpath.exists() and fpath.stat().st_size > 1024:
                if rec is None:
                    entries[key] = {
                        "file": f"narration/{fname}", "status": "generated", "group": gid,
                        "character": character, "voice": voice, "text": text,
                        "model": MODEL, "prompt": data.get("promptVersion", ""),
                    }
                continue
            jobs.append({
                "group": gid, "character": character, "voice": voice, "key": key,
                "text": text, "hash": h, "fpath": fpath, "instruction": instruction,
            })

    total_texts = len(seen)
    pending_total = len(jobs)
    if args.limit:
        jobs = jobs[: args.limit]
    chars = sum(len(j["text"]) for j in jobs)
    print(f"文案组 {len(data['lines'])} · 去重后 {total_texts} 条 · 音色 {', '.join(sorted(set(voices.values())))}")
    if args.limit:
        print(f"本次生成 {len(jobs)} 条 / 共缺 {pending_total} 条，共 {chars} 字")
    else:
        print(f"待生成 {len(jobs)} 条，共 {chars} 字（已有 {total_texts - len(jobs)} 条命中磁盘）")
    if args.dry_run or not jobs:
        for j in jobs[:20]:
            print(f"  - [{j['group']}] {j['voice']}  {j['text'][:28]}…")
            if args.show_text:
                print(f"      user     : {j['instruction']}")
                print("      assistant: " + neutralize_brackets(j["text"]))
        if len(jobs) > 20:
            print(f"  … 另有 {len(jobs) - 20} 条")
        if not jobs:
            save_manifest(manifest, total_texts_all)
        return 0

    keys = load_keys(args.key_file)
    if not keys:
        sys.exit("没有找到 Key：export MIMO_API_KEY=sk-xxx，或写入 .env.mimo，或用 --key-file 指定")
    if not args.skip_key_check:
        print(f"探测 {len(keys)} 个 Key …")
        probe_voice = voices.get("narrator") or next(iter(voices.values()))
        keys, bad = check_keys(keys, probe_voice)
        for tail, err in bad:
            print(f"  ✗ {tail}  {err}")
        print(f"  可用 {len(keys)} 个" + ("" if bad else "（全部可用）"))
        if not keys:
            print("没有可用的 Key：401 检查 Key 是否有效；402 对应账号需要充值。", file=sys.stderr)
            return 2
    concurrency = args.concurrency or max(1, 2 * len(keys))
    print(f"并发 {concurrency}")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    lock = threading.Lock()
    stop = threading.Event()
    state = {"done": 0, "ok": 0, "fail": 0, "fatal": None}
    failures = []
    start = time.time()

    def run(idx, job):
        if stop.is_set():
            return
        record = None
        last_error = None
        for attempt in range(ANOMALY_RETRIES + 1):
            key = keys[(idx + attempt) % len(keys)]
            try:
                tts_text = neutralize_brackets(job["text"])
                parts = [gen_one(c, key, job["voice"], job["instruction"]) for c in split_text(tts_text)]
                audio, raw_dur, dur = compress_silence(b"".join(parts), args.max_pause)
                if len(audio) < 1024 or not duration_is_sane(job["text"], dur):
                    lo, hi = duration_bounds(job["text"])
                    raise RuntimeError(f"生成的音频时长异常（{dur:.1f}s，期望 {lo:.1f}–{hi:.1f}s）")
                tmp = job["fpath"].with_name(job["fpath"].name + ".part")
                tmp.write_bytes(audio)
                os.replace(tmp, job["fpath"])
                record = {"file": f"narration/{job['fpath'].name}", "status": "generated",
                          "durationSec": round(dur, 1), "rawDurationSec": round(raw_dur, 1)}
                break
            except FatalAPIError as e:
                with lock:
                    state["fatal"] = str(e)
                stop.set()
                return  # 不改清单：保留原有记录，处理后重跑即可
            except Exception as e:
                last_error = e
                if attempt < ANOMALY_RETRIES:
                    time.sleep(1.5 * (attempt + 1))
                    continue
        if record is None:
            record = {"file": None, "status": "failed", "error": str(last_error)[:200]}
        with lock:
            entries[job["key"]] = {
                **record, "group": job["group"], "character": job["character"], "voice": job["voice"],
                "text": job["text"], "model": MODEL, "prompt": data.get("promptVersion", ""),
                "textHash": job["hash"], "generatedAt": datetime.now().isoformat(timespec="seconds"),
            }
            state["done"] += 1
            if record["status"] == "generated":
                state["ok"] += 1
            else:
                state["fail"] += 1
                failures.append((job["group"], job["voice"], record.get("error", "")[:120]))
            rate = state["done"] / max(time.time() - start, 1) * 60
            sys.stdout.write(f"\r  [{state['done']}/{len(jobs)}] ✅{state['ok']} ❌{state['fail']}  {rate:.0f}/min   ")
            sys.stdout.flush()
            if state["done"] % SAVE_EVERY == 0:
                save_manifest(manifest, total_texts_all)

    try:
        with concurrent.futures.ThreadPoolExecutor(max_workers=concurrency) as pool:
            list(pool.map(lambda a: run(*a), enumerate(jobs)))
    except KeyboardInterrupt:
        stop.set()
        print("\n已中断，进度已写入清单，重跑即可继续。")
    finally:
        save_manifest(manifest, total_texts_all)

    print(f"\n完成：✅{state['ok']} ❌{state['fail']}  耗时 {time.time() - start:.0f}s")
    if state["fatal"]:
        print(f"✗ 已停止：{state['fatal']}\n  401 检查 Key；402 账户余额不足，充值后重跑会从断点继续。")
    for gid, voice, err in failures[:30]:
        print(f"  - [{gid}] {voice}  {err}")
    total_mb = sum(f.stat().st_size for f in OUT_DIR.glob("*.mp3")) / 1048576
    print(f"public/narration/ 共 {len(list(OUT_DIR.glob('*.mp3')))} 个 mp3，约 {total_mb:.1f} MB")
    return 1 if (state["fail"] or state["fatal"]) else 0


if __name__ == "__main__":
    sys.exit(main())
