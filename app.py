import os, sqlite3, secrets, time, base64, re
from functools import wraps
from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()
app = Flask(__name__)
app.secret_key = os.getenv("FLASK_SECRET", secrets.token_hex(32))
DB = os.getenv("DATABASE_PATH", "nexora.db")
MAX_IMAGE_BYTES = 5 * 1024 * 1024
ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif"}

def db():
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    return con

def init_db():
    with db() as con:
        con.execute("""CREATE TABLE IF NOT EXISTS usage(
            id INTEGER PRIMARY KEY AUTOINCREMENT, provider TEXT, model TEXT,
            prompt TEXT, created REAL)""")

def admin_required(fn):
    @wraps(fn)
    def wrapped(*args, **kwargs):
        if not session.get("admin"):
            return redirect(url_for("admin_login"))
        return fn(*args, **kwargs)
    return wrapped

def provider_clients():
    clients = []
    if os.getenv("GROQ_API_KEY"):
        clients.append(("Groq", OpenAI(api_key=os.getenv("GROQ_API_KEY"),
            base_url="https://api.groq.com/openai/v1"),
            os.getenv("GROQ_MODEL", "openai/gpt-oss-20b"),
            os.getenv("GROQ_VISION_MODEL", "qwen/qwen3.8-27b")))
    if os.getenv("OPENROUTER_API_KEY"):
        clients.append(("OpenRouter", OpenAI(api_key=os.getenv("OPENROUTER_API_KEY"),
            base_url="https://openrouter.ai/api/v1",
            default_headers={"HTTP-Referer": os.getenv("SITE_URL", "https://example.com"),
                             "X-Title": "Nexora AI"}),
            os.getenv("OPENROUTER_MODEL", "openrouter/free"),
            os.getenv("OPENROUTER_VISION_MODEL", "openrouter/free")))
    return clients

def safe_messages(messages):
    result = []
    for m in messages[-24:]:
        if not isinstance(m, dict) or m.get("role") not in ("user", "assistant", "system"):
            continue
        content = m.get("content", "")
        if isinstance(content, str):
            result.append({"role": m["role"], "content": content[:12000]})
        elif isinstance(content, list) and m["role"] == "user":
            parts = []
            for part in content[:5]:
                if not isinstance(part, dict):
                    continue
                if part.get("type") == "text":
                    parts.append({"type": "text", "text": str(part.get("text", ""))[:12000]})
                elif part.get("type") == "image_url":
                    image_url = part.get("image_url", {})
                    url = image_url.get("url", "") if isinstance(image_url, dict) else ""
                    match = re.match(r"^data:(image/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/=]+)$", url)
                    if not match:
                        raise ValueError("ছবির ফরম্যাট সঠিক নয়। JPG, PNG, WEBP বা GIF ব্যবহার করুন।")
                    raw = base64.b64decode(match.group(2), validate=True)
                    if len(raw) > MAX_IMAGE_BYTES:
                        raise ValueError("ছবির সাইজ 5 MB-এর কম হতে হবে।")
                    parts.append({"type": "image_url", "image_url": {"url": url}})
            result.append({"role": "user", "content": parts})
    return result

@app.get("/")
def home():
    return render_template("index.html")

@app.get("/health")
def health():
    return {"ok": True, "app": "Nexora AI"}

@app.get("/api/models")
def models():
    result = []
    for provider, _, default, vision in provider_clients():
        result.append({"provider": provider, "id": default, "label": f"{provider} · {default}"})
    return jsonify(result)

@app.post("/api/chat")
def chat():
    data = request.get_json(silent=True) or {}
    try:
        messages = safe_messages(data.get("messages", []))
    except (ValueError, base64.binascii.Error) as exc:
        return jsonify(error=str(exc)), 400
    if not messages or messages[-1]["role"] != "user":
        return jsonify(error="শেষ মেসেজটি user হতে হবে।"), 400
    has_image = any(isinstance(p, dict) and p.get("type") == "image_url"
                    for m in messages if isinstance(m.get("content"), list)
                    for p in m["content"])
    clients = provider_clients()
    selected = (data.get("model") or "").strip()
    if selected:
        clients.sort(key=lambda x: 0 if selected == x[2] else 1)
    if not clients:
        return jsonify(error="Render Environment-এ GROQ_API_KEY অথবা OPENROUTER_API_KEY সেট করুন।"), 503

    errors = []
    for provider, client, normal_model, vision_model in clients:
        chosen = vision_model if has_image else normal_model
        if selected and selected == normal_model and not has_image:
            chosen = selected
        try:
            response = client.chat.completions.create(
                model=chosen, messages=messages, temperature=0.7,
                max_tokens=1800, timeout=60
            )
            answer = response.choices[0].message.content or ""
            with db() as con:
                prompt = messages[-1]["content"]
                if isinstance(prompt, list):
                    prompt = " [image attached] " + " ".join(
                        p.get("text", "") for p in prompt if p.get("type") == "text")
                con.execute("INSERT INTO usage(provider,model,prompt,created) VALUES(?,?,?,?)",
                    (provider, chosen, str(prompt)[:300], time.time()))
            return jsonify(reply=answer, provider=provider, model=chosen)
        except Exception as exc:
            errors.append(f"{provider}: {str(exc)[:180]}")
    return jsonify(error="ছবি/মেসেজ প্রসেস করা যায়নি। Vision model access ও API quota পরীক্ষা করুন।",
                   details=errors), 502

@app.post("/api/analyze")
def analyze():
    data = request.get_json(silent=True) or {}
    text = str(data.get("text", ""))[:18000]
    if not text.strip():
        return jsonify(error="ফাইল থেকে পড়া টেক্সট পাঠান।"), 400
    messages = [{"role":"user","content":"এই ফাইলের বিষয়বস্তু বিশ্লেষণ করে বাংলায় সারাংশ, গুরুত্বপূর্ণ তথ্য ও প্রশ্নোত্তর দাও:\n\n"+text}]
    for provider, client, model, _ in provider_clients():
        try:
            out = client.chat.completions.create(model=model, messages=messages, max_tokens=1800, timeout=45)
            return jsonify(reply=out.choices[0].message.content or "", provider=provider)
        except Exception:
            continue
    return jsonify(error="AI provider unavailable."), 503

@app.route("/admin", methods=["GET", "POST"])
def admin_login():
    if request.method == "POST":
        password = os.getenv("ADMIN_PASSWORD", "")
        if password and secrets.compare_digest(request.form.get("password", ""), password):
            session["admin"] = True
            return redirect(url_for("admin_dashboard"))
        return render_template("admin_login.html", error="ভুল পাসওয়ার্ড")
    if session.get("admin"):
        return redirect(url_for("admin_dashboard"))
    return render_template("admin_login.html")

@app.get("/admin/dashboard")
@admin_required
def admin_dashboard():
    with db() as con:
        total = con.execute("SELECT COUNT(*) n FROM usage").fetchone()["n"]
        rows = con.execute("SELECT provider,model,prompt,created FROM usage ORDER BY id DESC LIMIT 100").fetchall()
    return render_template("admin.html", total=total, rows=rows)

@app.get("/admin/logout")
def admin_logout():
    session.clear()
    return redirect(url_for("admin_login"))

init_db()
if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 5000)), debug=False)
