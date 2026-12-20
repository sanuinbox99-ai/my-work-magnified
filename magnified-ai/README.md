# MAGNIFIED AI
First section of the MAGNIFIED site: a dark AI assistant interface.

- `index.html` – the front end
- `netlify/functions/chat.mjs` – chat backend (keeps the API key off the page)
- Set in Netlify > Site configuration > Environment variables: `PROVIDER` (gemini or groq) and `GEMINI_API_KEY` or `GROQ_API_KEY`.
- Never commit API keys to this repository.
- Image generation uses Cloudflare Workers AI (FLUX.1 schnell) via `netlify/functions/image.mjs`. It needs `CF_ACCOUNT_ID` and `CF_API_TOKEN` (Workers AI permission). Each person can make 50 images per UTC day, counted in Netlify Database (`netlify/database/migrations`).
- Voice assistant runs in the browser: speech recognition hears the question, the chat backend answers it (asked for short spoken-style replies), and the browser’s built-in voices read the answer aloud (the most natural voice on the device is chosen automatically). An optional “Natural” voice quality (English only) uses Cloudflare Workers AI, Deepgram Aura-1, via `netlify/functions/speak.mjs` with the same `CF_ACCOUNT_ID` and `CF_API_TOKEN`; it shares Cloudflare’s free daily allowance with image generation and falls back to the device voice when unavailable. Voice settings (language, male/female, voice) are saved in the visitor’s browser. Works in Chrome, Edge and Safari; Firefox has no speech recognition.
- Web search is not connected yet.
api done
