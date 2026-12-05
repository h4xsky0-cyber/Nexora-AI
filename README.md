# Nexora AI

A responsive Flask AI starter platform for Render Free.

## Included
- Gemini-powered chat, coding, study and translation modes
- PDF/TXT/MD/CSV text extraction and analysis
- Optional image-generation handoff to a community image endpoint
- Password-protected basic admin status page
- Responsive dark interface

## Important free-tier notes
- Create a Gemini API key in Google AI Studio and add it as `GEMINI_API_KEY` in Render. Never put the key in frontend code or commit it to GitHub.
- Gemini free-tier model availability, quotas and terms can change. Check the official pricing page before use.
- Render Free web services can sleep when idle and have no persistent local disk. This starter stores chat history in the browser only; it does not promise server-side permanent user accounts or cloud history.
- The image feature opens a third-party community endpoint. Its availability, privacy, limits and free status are not guaranteed by Nexora AI.
- Do not upload confidential or sensitive documents to third-party AI services.

## Deploy
1. Download and unzip this project.
2. Push the folder contents to a new GitHub repository.
3. In Render choose **New + → Blueprint**, connect the repository and apply `render.yaml`.
4. In Render Environment add `GEMINI_API_KEY` and a strong `ADMIN_PASSWORD`.
5. Deploy. Open the generated `onrender.com` URL.
6. Admin page: `/admin`.

## Local run
```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Set environment variables in your shell or use python-dotenv locally.
python app.py
```

This is a starter project, not an unlimited or production-grade service. Add proper database-backed accounts, abuse protection, privacy policy and rate limiting before inviting public users.
