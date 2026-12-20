# MAGNIFIED AI
First section of the MAGNIFIED site: a dark AI assistant interface.

- `index.html` – the front end
- `netlify/functions/chat.mjs` – chat backend (keeps the API key off the page)
- Set in Netlify > Site configuration > Environment variables: `PROVIDER` (gemini or groq) and `GEMINI_API_KEY` or `GROQ_API_KEY`.
- Never commit API keys to this repository.
- Image generation uses Cloudflare Workers AI (FLUX.1 schnell) via `netlify/functions/image.mjs`. It needs `CF_ACCOUNT_ID` and `CF_API_TOKEN` (Workers AI permission). Each person can make 50 images per UTC day, counted in Netlify Database (`netlify/database/migrations`).
- Web search is not connected yet.
api done
