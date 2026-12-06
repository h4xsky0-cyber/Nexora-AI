# Nexora AI

Chat, ছবি তৈরি ও ভিডিও তৈরি — সবই Pollinations API দিয়ে।
Developer: **Asikur Rahman Opu (Asik)**

## ফিচার
- চ্যাট (streaming, Markdown, code copy, regenerate, stop বাটন)
- ছবি তৈরি (Text → Image) ও ভিডিও তৈরি (Text → Video)
- ছবি/ফাইল আপলোড (TXT, MD, CSV, JSON, PDF, DOCX)
- ভয়েস ইনপুট, চ্যাট এক্সপোর্ট, চ্যাট হিস্টরি
- Dark / Light মোড, মোবাইল-ফ্রেন্ডলি UI
- প্রতিদিন প্রথমবার ঢুকলে ডেভেলপার ক্রেডিট popup

## চালানোর নিয়ম
1. `python -m venv .venv && source .venv/bin/activate`  (Windows: `.venv\Scripts\activate`)
2. `pip install -r requirements.txt`
3. `.env.example` কপি করে `.env` নাম দিন, তারপর `POLLINATIONS_API_KEY=sk_...` বসান
4. `python app.py`
5. ব্রাউজারে খুলুন: http://127.0.0.1:5000

## Render-এ deploy
Environment Variables-এ `POLLINATIONS_API_KEY` যোগ করুন (key কখনো কোডে বা GitHub-এ রাখবেন না)।
Start command: `gunicorn app:app --workers 1 --threads 8 --timeout 300`

## Docker
```bash
docker build -t nexora-ai .
docker run -p 10000:10000 --env-file .env nexora-ai
```

## মডেল বদলানো
`.env`-এ `POLLINATIONS_TEXT_MODEL`, `POLLINATIONS_IMAGE_MODEL`, `POLLINATIONS_VIDEO_MODEL` বদলান।
মডেলের তালিকা: https://gen.pollinations.ai/v1/models
