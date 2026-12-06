import os, sqlite3, secrets, time
from functools import wraps
from flask import Flask, render_template, request, jsonify, session, redirect, url_for
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()
app = Flask(__name__)
app.secret_key = os.getenv("FLASK_SECRET", secrets.token_hex(32))
DB = os.getenv("DATABASE_PATH", "nexora.db")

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
                        os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")))
    if os.getenv("OPENROUTER_API_KEY"):
        clients.append(("OpenRouter", OpenAI(api_key=os.getenv("OPENROUTER_API_KEY"),
                       base_url="https://openrouter.ai/api/v1",
                       default_headers={"HTTP-Referer": os.getenv("SITE_URL", "https://example.com"),
                                        "X-Title": "Nexora AI"}),
                        os.getenv("OPENROUTER_MODEL", "openrouter/free")))
    return clients

@app.get("/")
def home():
    return render_template("index.html")

@app.get("/health")
def health():
    return {"ok": True, "app": "Nexora AI"}

@app.get("/api/models")
def models():
    result = []
    for provider, client, default in provider_clients():
        result.append({"provider": provider, "id": default, "label": f"{provider} · {default}"})
    return jsonify(result)

@app.post("/api/chat")
def chat():
    data = request.get_json(silent=True) or {}
    messages = data.get("messages", [])
    model = (data.get("model") or "").strip()
    if not isinstance(messages, list) or not messages:
        return jsonify(error="একটি মেসেজ লিখুন।"), 400
    safe_messages = []
    for m in messages[-24:]:
        if not isinstance(m, dict) or m.get("role") not in ("user", "assistant", "system"):
            continue
        content = m.get("content", "")
        if isinstance(content, str):
            safe_messages.append({"role": m["role"], "content": content[:12000]})
    if not safe_messages or safe_messages[-1]["role"] != "user":
        return jsonify(error="শেষ মেসেজটি user হতে হবে।"), 400

    clients = provider_clients()
    if model:
        # A selected model is tried against its matching provider first.
        clients.sort(key=lambda x: 0 if model == x[2] else 1)
    if not clients:
        return jsonify(error="Server এ GROQ_API_KEY অথবা OPENROUTER_API_KEY সেট করুন।"), 503

    errors = []
    for provider, client, default_model in clients:
        chosen = model if model and (model == default_model or model.startswith("openrouter/") and provider == "OpenRouter") else default_model
        try:
            response = client.chat.completions.create(
                model=chosen, messages=safe_messages, temperature=0.7,
                max_tokens=1800, timeout=45
            )
            answer = response.choices[0].message.content or ""
            with db() as con:
                con.execute("INSERT INTO usage(provider,model,prompt,created) VALUES(?,?,?,?)",
                            (provider, chosen, safe_messages[-1]["content"][:300], time.time()))
            return jsonify(reply=answer, provider=provider, model=chosen)
        except Exception as exc:
            errors.append(f"{provider}: {str(exc)[:240]}")
    return jsonify(error="সব provider ব্যর্থ হয়েছে। API key, model access ও quota পরীক্ষা করুন।",
                   details=errors), 502

@app.post("/api/analyze")
def analyze():
    data = request.get_json(silent=True) or {}
    text = str(data.get("text", ""))[:18000]
    if not text.strip():
        return jsonify(error="ফাইল থেকে পড়া টেক্সট পাঠান।"), 400
    msgs = [{"role":"user","content":"এই ফাইলের বিষয়বস্তু বিশ্লেষণ করে বাংলায় সারাংশ, গুরুত্বপূর্ণ তথ্য ও প্রশ্নোত্তর দাও:\n\n"+text}]
    # Reuse normal fallback logic.
    req = request
    clients = provider_clients()
    for provider, client, model in clients:
        try:
            out = client.chat.completions.create(model=model, messages=msgs, max_tokens=1800, timeout=45)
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
