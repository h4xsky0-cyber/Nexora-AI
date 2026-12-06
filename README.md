# Nexora AI

ChatGPT-inspired responsive AI chat web app using Groq + OpenRouter with provider fallback.

## Features
- Responsive dark chat interface
- Groq/OpenRouter automatic fallback
- Provider/model selector (configured default models)
- Browser-side chat history
- TXT/MD/PDF file text extraction in browser (PDF.js)
- File analyzer endpoint
- Admin login and usage monitor
- Render deployment configuration

## Run locally
1. Install Python 3.11+
2. `python -m venv .venv`
3. Activate the environment
4. `pip install -r requirements.txt`
5. Copy `.env.example` to `.env`, then add API keys
6. `python app.py`
7. Open `http://127.0.0.1:5000`

## Render deploy
1. Upload the extracted project files to a GitHub repository.
2. Render → New → Blueprint → connect that repository.
3. Add `GROQ_API_KEY`, `OPENROUTER_API_KEY`, and a strong `ADMIN_PASSWORD` in Environment.
4. Deploy. Admin page: `/admin`.

API keys must stay in Render Environment Variables, never in frontend JavaScript or GitHub.

## Notes
- OpenRouter free models and Groq model availability/quotas can change.
- The app tries Groq first, then OpenRouter. If a provider rejects a model or runs out of quota, it tries the next configured provider.
- Chat history is stored in the user's browser localStorage, not synced across devices.
- The usage table uses SQLite. Render's free filesystem can be ephemeral; use a persistent disk or hosted database for durable admin logs.
- Image understanding is not wired into this starter UI. Image generation is not included because available models may require paid credits. Do not assume any provider is free or unlimited.
- The model selector lists the configured default model for each provider; add more models by configuring backend model IDs and exposing them in `/api/models`.
