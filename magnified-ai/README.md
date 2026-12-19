# MAGNIFIED AI
First section of the MAGNIFIED site: a dark AI assistant interface.

- `index.html` – the front end
- `netlify/functions/chat.mjs` – chat backend (keeps the API key off the page)
- Set in Netlify > Site configuration > Environment variables: `PROVIDER` (gemini or groq) and `GEMINI_API_KEY` or `GROQ_API_KEY`.
- Never commit API keys to this repository.
- Image generation and web search are not connected yet.
api done
