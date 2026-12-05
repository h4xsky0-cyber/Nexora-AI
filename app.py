import os, io, time, secrets
from flask import Flask, render_template, request, jsonify, session, redirect, url_for
import requests
from pypdf import PdfReader

app = Flask(__name__)
app.secret_key = os.environ.get("FLASK_SECRET", secrets.token_hex(32))
app.config["MAX_CONTENT_LENGTH"] = 12 * 1024 * 1024

GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY", "").strip()
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "")
started = time.time()
request_count = 0

MODES = {
    "chat": "You are Nexora AI, a helpful, clear and friendly AI assistant. Answer accurately.",
    "code": "You are Nexora AI Coding Assistant. Explain code clearly, provide safe, working examples and mention assumptions.",
    "study": "You are Nexora AI Study Assistant. Teach step by step in simple language and encourage learning.",
    "translate": "You are Nexora AI Translator. Translate faithfully and preserve meaning and tone. If target language is unclear, ask.",
}

@app.get("/")
def home():
    return render_template("index.html")

@app.get("/health")
def health():
    return jsonify(status="ok", service="Nexora AI")

@app.post("/api/chat")
def chat():
    global request_count
    if not GEMINI_API_KEY:
        return jsonify(error="Server admin has not configured GEMINI_API_KEY yet."), 503
    data = request.get_json(silent=True) or {}
    messages = data.get("messages", [])
    mode = data.get("mode", "chat")
    if mode not in MODES: mode = "chat"
    if not isinstance(messages, list) or not messages:
        return jsonify(error="Please enter a message."), 400
    contents = []
    for m in messages[-16:]:
        role = "model" if m.get("role") == "assistant" else "user"
        content = str(m.get("content", ""))[:12000]
        if content.strip():
            contents.append({"role": role, "parts": [{"text": content}]})
    if not contents or contents[-1]["role"] != "user":
        return jsonify(error="Last message must be from the user."), 400
    payload = {
        "system_instruction": {"parts": [{"text": MODES[mode]}]},
        "contents": contents,
        "generationConfig": {"temperature": 0.7, "maxOutputTokens": 2048}
    }
    try:
        r = requests.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent",
            params={"key": GEMINI_API_KEY}, json=payload, timeout=60
        )
        if r.status_code != 200:
            try: msg = r.json().get("error", {}).get("message", "AI provider error")
            except Exception: msg = "AI provider error"
            return jsonify(error=f"AI provider returned {r.status_code}: {msg}"), 502
        result = r.json()
        answer = "".join(p.get("text", "") for p in result.get("candidates", [{}])[0].get("content", {}).get("parts", []))
        if not answer:
            return jsonify(error="The AI returned an empty response. Try again."), 502
        request_count += 1
        return jsonify(reply=answer)
    except requests.Timeout:
        return jsonify(error="The AI request timed out. Please try again."), 504
    except requests.RequestException:
        return jsonify(error="Could not connect to the AI provider."), 502

@app.post("/api/analyze")
def analyze():
    if not GEMINI_API_KEY:
        return jsonify(error="Server admin has not configured GEMINI_API_KEY yet."), 503
    uploaded = request.files.get("file")
    if not uploaded or not uploaded.filename:
        return jsonify(error="Choose a PDF or text file."), 400
    name = uploaded.filename.lower()
    try:
        if name.endswith(".pdf"):
            reader = PdfReader(uploaded.stream)
            text = "\n".join((p.extract_text() or "") for p in reader.pages[:30])
        elif name.endswith((".txt", ".md", ".csv")):
            text = uploaded.read(1_000_000).decode("utf-8", errors="replace")
        else:
            return jsonify(error="Supported formats: PDF, TXT, MD, CSV."), 400
        text = text[:24000]
        if not text.strip():
            return jsonify(error="No readable text found in this file."), 400
        question = request.form.get("question", "Summarize this file and list its key points.")
        prompt = f"Analyze the following user-provided document. User request: {question[:1000]}\n\nDOCUMENT:\n{text}"
        payload = {"system_instruction":{"parts":[{"text":MODES["study"]}]},
                   "contents":[{"role":"user","parts":[{"text":prompt}]}]}
        r = requests.post(f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent",
                          params={"key":GEMINI_API_KEY}, json=payload, timeout=60)
        if r.status_code != 200:
            return jsonify(error="AI provider error. Check API key and quota."), 502
        answer = "".join(p.get("text","") for p in r.json().get("candidates",[{}])[0].get("content",{}).get("parts",[]))
        return jsonify(reply=answer or "No response generated.")
    except Exception as e:
        return jsonify(error=f"Could not read this file: {str(e)[:180]}"), 400

@app.post("/api/image")
def image():
    # Optional community endpoint; availability and limits are controlled by its provider.
    data = request.get_json(silent=True) or {}
    prompt = str(data.get("prompt","")).strip()[:500]
    if not prompt:
        return jsonify(error="Enter an image description."), 400
    # UI opens the provider's image endpoint in a new tab; no API key is exposed.
    from urllib.parse import quote
    return jsonify(url="https://image.pollinations.ai/prompt/" + quote(prompt, safe=""))

@app.get("/admin")
def admin():
    if not ADMIN_PASSWORD:
        return "Admin dashboard is disabled. Set ADMIN_PASSWORD in Render environment variables.", 503
    if not session.get("is_admin"):
        return render_template("admin_login.html")
    return render_template("admin.html", uptime=int(time.time()-started), requests=request_count)

@app.post("/admin/login")
def admin_login():
    if ADMIN_PASSWORD and request.form.get("password") == ADMIN_PASSWORD:
        session["is_admin"] = True
        return redirect(url_for("admin"))
    return render_template("admin_login.html", error="Incorrect password"), 401

@app.post("/admin/logout")
def admin_logout():
    session.clear()
    return redirect(url_for("home"))

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.environ.get("PORT", 5000)))
