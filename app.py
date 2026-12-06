import os
import re
import json
import time
import uuid
import base64
import sqlite3
import secrets
import threading
from collections import defaultdict
from urllib.parse import quote

import requests
from flask import (
    Flask, render_template, request, jsonify, Response,
    stream_with_context, send_from_directory, abort
)
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
app.secret_key = os.getenv("FLASK_SECRET", secrets.token_hex(32))

# ---------------------------------------------------------------- config
DB = os.getenv("DATABASE_PATH", "nexora.db")
POLLINATIONS_KEY = os.getenv("POLLINATIONS_API_KEY", "").strip()
BASE = os.getenv("POLLINATIONS_BASE", "https://gen.pollinations.ai").rstrip("/")

TEXT_MODEL = os.getenv("POLLINATIONS_TEXT_MODEL", "openai")
IMAGE_MODEL = os.getenv("POLLINATIONS_IMAGE_MODEL", "tongyi-mai/z-image-turbo")
VIDEO_MODEL = os.getenv("POLLINATIONS_VIDEO_MODEL", "google/veo-3.1-fast")

MEDIA_DIR = os.getenv("MEDIA_DIR", "/tmp/nexora_media")
MEDIA_TTL = 6 * 60 * 60          # keep generated files 6 hours
MAX_IMAGE_BYTES = 5 * 1024 * 1024
os.makedirs(MEDIA_DIR, exist_ok=True)

SYSTEM_PROMPT = (
    "You are Nexora AI, a friendly and helpful assistant created by "
    "Asikur Rahman Opu (Asik). Reply in the same language as the user "
    "(Bengali, English or Banglish). Use Markdown for code and lists."
)

# Selectable models shown in the UI (fallback list; /api/models tries to refresh it)
DEFAULT_CHAT_MODELS = [
    {"id": "openai", "label": "Nexora Smart (Auto)"},
    {"id": "openai/gpt-5.4-nano", "label": "GPT-5.4 Nano"},
    {"id": "google/gemini-3.7-flash", "label": "Gemini 3.7 Flash"},
    {"id": "deepseek/deepseek-v4-flash", "label": "DeepSeek V4 Flash"},
    {"id": "mistralai/mistral-small-4", "label": "Mistral Small 4"},
]
IMAGE_MODELS = [
    {"id": "tongyi-mai/z-image-turbo", "label": "Z-Image Turbo (দ্রুত)"},
    {"id": "black-forest-labs/flux.1-schnell", "label": "Flux Schnell"},
    {"id": "black-forest-labs/flux.2-pro", "label": "Flux 2 Pro"},
    {"id": "bytedance/seedream-4.5", "label": "Seedream 4.5"},
    {"id": "openai/gpt-image-1-mini", "label": "GPT Image Mini"},
]
VIDEO_MODELS = [
    {"id": "google/veo-3.1-fast", "label": "Veo 3.1 Fast"},
    {"id": "bytedance/seedance-1-pro-fast", "label": "Seedance Pro Fast"},
    {"id": "alibaba/wan-2.6", "label": "Wan 2.6"},
    {"id": "x-ai/grok-imagine-video", "label": "Grok Imagine Video"},
]

# ---------------------------------------------------------------- helpers
rate_limit = defaultdict(list)
RATE_LIMIT = 30
RATE_WINDOW = 60
_rl_lock = threading.Lock()


def client_ip():
    fwd = request.headers.get("X-Forwarded-For", "")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.remote_addr or "unknown"


def check_rate_limit(limit=RATE_LIMIT, bucket="chat"):
    key = f"{client_ip()}:{bucket}"
    now = time.time()
    with _rl_lock:
        rate_limit[key] = [t for t in rate_limit[key] if now - t < RATE_WINDOW]
        if len(rate_limit[key]) >= limit:
            return False
        rate_limit[key].append(now)
    return True


def db():
    con = sqlite3.connect(DB, timeout=10)
    con.row_factory = sqlite3.Row
    return con


def init_db():
    try:
        with db() as con:
            con.execute(
                """CREATE TABLE IF NOT EXISTS usage(
                   id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, model TEXT,
                   prompt TEXT, created REAL)"""
            )
    except Exception:
        pass


def log_usage(kind, model, prompt):
    try:
        with db() as con:
            con.execute(
                "INSERT INTO usage(kind, model, prompt, created) VALUES(?,?,?,?)",
                (kind, model, str(prompt)[:300], time.time()),
            )
    except Exception:
        pass


def auth_headers():
    return {"Authorization": f"Bearer {POLLINATIONS_KEY}"}


def no_key_response():
    return jsonify(error="সার্ভারে POLLINATIONS_API_KEY সেট করা নেই।"), 503


def friendly_http_error(status, body=""):
    if status == 401:
        return "API key ভুল বা মেয়াদোত্তীর্ণ (401)।"
    if status == 402:
        return "Pollinations balance (pollen) শেষ হয়ে গেছে (402)।"
    if status == 429:
        return "অনেক বেশি রিকোয়েস্ট, কিছুক্ষণ পরে চেষ্টা করুন (429)।"
    if status in (502, 503, 504):
        return "মডেল সার্ভার এখন ব্যস্ত, একটু পরে আবার চেষ্টা করুন।"
    snippet = (body or "")[:160].replace("\n", " ")
    return f"ত্রুটি ({status}) {snippet}".strip()


def safe_messages(messages):
    """Validate chat history coming from the browser."""
    result = []
    for m in (messages or [])[-24:]:
        if not isinstance(m, dict) or m.get("role") not in ("user", "assistant"):
            continue
        content = m.get("content", "")
        if isinstance(content, str):
            if content.strip():
                result.append({"role": m["role"], "content": content[:12000]})
        elif isinstance(content, list) and m["role"] == "user":
            parts = []
            for part in content[:5]:
                if not isinstance(part, dict):
                    continue
                if part.get("type") == "text":
                    txt = str(part.get("text", ""))[:12000]
                    if txt.strip():
                        parts.append({"type": "text", "text": txt})
                elif part.get("type") == "image_url":
                    image_url = part.get("image_url", {})
                    url = image_url.get("url", "") if isinstance(image_url, dict) else ""
                    match = re.match(
                        r"^data:(image/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$", url
                    )
                    if not match:
                        raise ValueError("ছবির ফরম্যাট সঠিক নয়। JPG, PNG, WEBP বা GIF দিন।")
                    raw = base64.b64decode(match.group(2), validate=True)
                    if len(raw) > MAX_IMAGE_BYTES:
                        raise ValueError("ছবির সাইজ 5 MB-এর কম হতে হবে।")
                    parts.append({"type": "image_url", "image_url": {"url": url}})
            if parts:
                result.append({"role": "user", "content": parts})
    return result


def cleanup_media():
    now = time.time()
    try:
        for name in os.listdir(MEDIA_DIR):
            path = os.path.join(MEDIA_DIR, name)
            if os.path.isfile(path) and now - os.path.getmtime(path) > MEDIA_TTL:
                os.remove(path)
    except Exception:
        pass


# ---------------------------------------------------------------- pages
@app.get("/")
def home():
    return render_template("index.html")


@app.get("/health")
def health():
    return {"ok": True, "app": "Nexora AI", "key_set": bool(POLLINATIONS_KEY)}


@app.get("/api/models")
def models():
    chat_models = list(DEFAULT_CHAT_MODELS)
    return jsonify(chat=chat_models, image=IMAGE_MODELS, video=VIDEO_MODELS)


@app.get("/media/<path:name>")
def media(name):
    if not re.match(r"^[a-f0-9]{32}\.(png|jpg|jpeg|webp|mp4|svg)$", name):
        abort(404)
    return send_from_directory(MEDIA_DIR, name, conditional=True, max_age=3600)


# ---------------------------------------------------------------- chat
@app.post("/api/chat")
def chat():
    if not POLLINATIONS_KEY:
        return no_key_response()
    if not check_rate_limit():
        return jsonify(error="অনেক বেশি রিকোয়েস্ট। এক মিনিট পরে চেষ্টা করুন।"), 429

    data = request.get_json(silent=True) or {}
    try:
        messages = safe_messages(data.get("messages", []))
    except (ValueError, base64.binascii.Error) as exc:
        return jsonify(error=str(exc)), 400
    if not messages or messages[-1]["role"] != "user":
        return jsonify(error="শেষ মেসেজটি user-এর হতে হবে।"), 400

    model = (data.get("model") or TEXT_MODEL).strip()[:80]
    payload = {
        "model": model,
        "messages": [{"role": "system", "content": SYSTEM_PROMPT}] + messages,
        "stream": True,
        "temperature": 0.7,
        "max_tokens": 2000,
    }
    log_usage("chat", model, str(messages[-1]["content"])[:300])

    def generate():
        try:
            with requests.post(
                f"{BASE}/v1/chat/completions",
                headers={**auth_headers(), "Content-Type": "application/json"},
                json=payload,
                stream=True,
                timeout=(10, 120),
            ) as resp:
                if resp.status_code != 200:
                    yield "event: error\ndata: " + friendly_http_error(
                        resp.status_code, resp.text
                    ).replace("\n", " ") + "\n\n"
                    return
                for raw in resp.iter_lines(decode_unicode=False):
                    if not raw:
                        continue
                    line = raw.decode("utf-8", errors="ignore")
                    if not line.startswith("data:"):
                        continue
                    body = line[5:].strip()
                    if body == "[DONE]":
                        break
                    try:
                        obj = json.loads(body)
                        choices = obj.get("choices") or []
                        if not choices:
                            continue
                        delta = (choices[0].get("delta") or {}).get("content") or ""
                    except Exception:
                        continue
                    if delta:
                        # JSON-encode so newlines survive SSE framing
                        yield "data: " + json.dumps(delta, ensure_ascii=False) + "\n\n"
                yield "event: done\ndata: [DONE]\n\n"
        except requests.Timeout:
            yield "event: error\ndata: সময় শেষ হয়ে গেছে, আবার চেষ্টা করুন।\n\n"
        except Exception as exc:  # noqa
            yield "event: error\ndata: " + str(exc)[:120].replace("\n", " ") + "\n\n"

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@app.post("/api/analyze")
def analyze():
    if not POLLINATIONS_KEY:
        return no_key_response()
    if not check_rate_limit():
        return jsonify(error="অনেক বেশি রিকোয়েস্ট।"), 429
    data = request.get_json(silent=True) or {}
    text = str(data.get("text", ""))[:18000]
    if not text.strip():
        return jsonify(error="টেক্সট পাঠান।"), 400
    try:
        resp = requests.post(
            f"{BASE}/v1/chat/completions",
            headers={**auth_headers(), "Content-Type": "application/json"},
            json={
                "model": TEXT_MODEL,
                "messages": [
                    {"role": "user",
                     "content": "এই ফাইলের বিষয়বস্তু বিশ্লেষণ করে বাংলায় সারাংশ দাও:\n\n" + text}
                ],
                "max_tokens": 1800,
            },
            timeout=90,
        )
        if resp.status_code != 200:
            return jsonify(error=friendly_http_error(resp.status_code, resp.text)), 502
        out = resp.json()["choices"][0]["message"]["content"] or ""
        return jsonify(reply=out)
    except Exception as exc:  # noqa
        return jsonify(error=str(exc)[:150]), 502


# ---------------------------------------------------------------- media jobs
JOBS = {}
_jobs_lock = threading.Lock()


def set_job(job_id, **fields):
    with _jobs_lock:
        if job_id in JOBS:
            JOBS[job_id].update(fields)


def run_image_job(job_id, prompt, model, width, height, seed):
    try:
        url = f"{BASE}/image/{quote(prompt, safe='')}"
        params = {
            "model": model, "width": width, "height": height,
            "seed": seed, "nologo": "true",
        }
        resp = requests.get(url, params=params, headers=auth_headers(), timeout=(10, 180))
        ctype = resp.headers.get("Content-Type", "")
        if resp.status_code != 200 or not ctype.startswith("image/"):
            set_job(job_id, status="error",
                    error=friendly_http_error(resp.status_code, resp.text if "text" in ctype or "json" in ctype else ""))
            return
        ext = "png" if "png" in ctype else "svg" if "svg" in ctype else "webp" if "webp" in ctype else "jpg"
        name = f"{uuid.uuid4().hex}.{ext}"
        with open(os.path.join(MEDIA_DIR, name), "wb") as f:
            f.write(resp.content)
        set_job(job_id, status="done", url=f"/media/{name}")
    except requests.Timeout:
        set_job(job_id, status="error", error="ছবি তৈরিতে অনেক সময় লাগছে, আবার চেষ্টা করুন।")
    except Exception as exc:  # noqa
        set_job(job_id, status="error", error=str(exc)[:150])


def run_video_job(job_id, prompt, model, duration, aspect):
    try:
        url = f"{BASE}/video/{quote(prompt, safe='')}"
        params = {"model": model, "duration": duration, "aspectRatio": aspect}
        name = f"{uuid.uuid4().hex}.mp4"
        path = os.path.join(MEDIA_DIR, name)
        with requests.get(url, params=params, headers=auth_headers(),
                          stream=True, timeout=(10, 600)) as resp:
            ctype = resp.headers.get("Content-Type", "")
            if resp.status_code != 200 or not ctype.startswith("video/"):
                body = ""
                try:
                    body = resp.text if ("text" in ctype or "json" in ctype) else ""
                except Exception:
                    pass
                set_job(job_id, status="error", error=friendly_http_error(resp.status_code, body))
                return
            with open(path, "wb") as f:
                for chunk in resp.iter_content(chunk_size=256 * 1024):
                    if chunk:
                        f.write(chunk)
        set_job(job_id, status="done", url=f"/media/{name}")
    except requests.Timeout:
        set_job(job_id, status="error", error="ভিডিও তৈরিতে অনেক সময় লাগছে, আবার চেষ্টা করুন।")
    except Exception as exc:  # noqa
        set_job(job_id, status="error", error=str(exc)[:150])


def start_job(kind, target, *args):
    cleanup_media()
    job_id = uuid.uuid4().hex
    with _jobs_lock:
        # drop old jobs
        now = time.time()
        for k in [k for k, v in JOBS.items() if now - v["created"] > 3600]:
            JOBS.pop(k, None)
        JOBS[job_id] = {"status": "running", "kind": kind, "created": now}
    threading.Thread(target=target, args=(job_id, *args), daemon=True).start()
    return job_id


def clean_prompt(value, limit=1200):
    return re.sub(r"\s+", " ", str(value or "")).strip()[:limit]


@app.post("/api/image")
def image():
    if not POLLINATIONS_KEY:
        return no_key_response()
    if not check_rate_limit(10, "image"):
        return jsonify(error="অনেক বেশি রিকোয়েস্ট। এক মিনিট পরে চেষ্টা করুন।"), 429
    data = request.get_json(silent=True) or {}
    prompt = clean_prompt(data.get("prompt"))
    if not prompt:
        return jsonify(error="ছবির বর্ণনা লিখুন।"), 400
    allowed = {m["id"] for m in IMAGE_MODELS}
    model = data.get("model") if data.get("model") in allowed else IMAGE_MODEL
    sizes = {"1:1": (1024, 1024), "16:9": (1280, 720), "9:16": (720, 1280),
             "4:3": (1024, 768), "3:4": (768, 1024)}
    width, height = sizes.get(data.get("ratio"), (1024, 1024))
    seed = int(time.time()) % 2147483000
    log_usage("image", model, prompt)
    return jsonify(job=start_job("image", run_image_job, prompt, model, width, height, seed))


@app.post("/api/video")
def video():
    if not POLLINATIONS_KEY:
        return no_key_response()
    if not check_rate_limit(5, "video"):
        return jsonify(error="অনেক বেশি রিকোয়েস্ট। এক মিনিট পরে চেষ্টা করুন।"), 429
    data = request.get_json(silent=True) or {}
    prompt = clean_prompt(data.get("prompt"))
    if not prompt:
        return jsonify(error="ভিডিওর বর্ণনা লিখুন।"), 400
    allowed = {m["id"] for m in VIDEO_MODELS}
    model = data.get("model") if data.get("model") in allowed else VIDEO_MODEL
    try:
        duration = int(data.get("duration", 4))
    except (TypeError, ValueError):
        duration = 4
    duration = duration if duration in (4, 6, 8) else 4
    aspect = data.get("ratio") if data.get("ratio") in ("16:9", "9:16") else "16:9"
    log_usage("video", model, prompt)
    return jsonify(job=start_job("video", run_video_job, prompt, model, duration, aspect))


@app.get("/api/job/<job_id>")
def job_status(job_id):
    with _jobs_lock:
        job = JOBS.get(job_id)
        if not job:
            return jsonify(status="error", error="কাজটি খুঁজে পাওয়া যায়নি, আবার চেষ্টা করুন।"), 404
        return jsonify({k: v for k, v in job.items() if k in ("status", "url", "error", "kind")})


init_db()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 5000)), debug=False, threaded=True)
