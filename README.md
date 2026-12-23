# Joy in the Journey

28 Adventist Bible studies with an offline Bible (Afrikaans, KJV, WEB, isiXhosa),
a journal and highlights. Live at https://leemcq.github.io/joy-in-the-journey/

React, TypeScript, Tailwind and Vite, with a small Rust engine compiled to
WebAssembly for the Bible.

## Develop

```bash
npm install
npm run dev
npm run build    # type-check and build to dist/
```

Pushing to `main` builds and deploys to GitHub Pages.

## The Bible engine

`engine/` holds the Rust code and the source texts. It produces two things, both
committed, so GitHub Actions never needs Rust:

- `public/bibles/<id>-1.bin`: each Bible compressed per book (about 1.2 MB each)
- `src/lib/bible.wasm`: decompression and search

Opening a book downloads only that book. After changing anything in `engine/`,
run `engine/build.sh`. If a Bible's text changes, also raise the version there and
in `src/lib/bible.ts`.

## Where things are saved

| Data | Place |
|------|-------|
| Answers, highlights, settings, plan | IndexedDB `joy-journey-db` (never rename) |
| Bibles | Cache Storage `joy-bibles` |
| AI keys, study groups | localStorage |

## Choosing an AI provider (Ask AI)

Ask AI (chat, study questions and the Bible popup) can answer through either:

- **Joy in the Journey server** — the shared Cloudflare Worker proxy (`VITE_AI_PROXY_URL`, default `sda-bible-ai.mcquir4l.workers.dev`). No key needed.
- **Your own key** — pick a provider in **More → AI provider**, paste your key, tap **Save**, then **Test**.

| Provider | Model | Key |
|----------|-------|-----|
| Gemini (recommended) | `gemini-3.8-flash` (falls back to 3.7 / 3.6) | Free tier — [aistudio.google.com/apikey](https://aistudio.google.com/apikey) |
| Groq | `openai/gpt-oss-120b` | Free tier — [console.groq.com](https://console.groq.com) |
| Grok (xAI) | `grok-4.7` | Paid — [console.x.ai](https://console.x.ai) (may hit CORS; use OpenRouter if so) |
| DeepSeek | `deepseek-flash` | Paid — [platform.deepseek.com](https://platform.deepseek.com/api_keys) |
| Claude (Anthropic) | `claude-sonnet-5` | Paid — [console.anthropic.com](https://console.anthropic.com) |
| ChatGPT (OpenAI) | `gpt-5-mini` | Paid — [platform.openai.com](https://platform.openai.com/api-keys) |
| OpenRouter | `openai/gpt-oss-120b` | Paid — [openrouter.ai/keys](https://openrouter.ai/keys) |

Keys are **bring-your-own and stay on the device**: each is saved only in that browser's
`localStorage` (`joy_ai_key_<provider>`, active choice in `joy_ai_provider`) and sent straight
to the chosen provider — never to our server and never committed to this repo. Normal, Deep
and Explanatory modes use the same system prompts on every route. Providers live in
`src/lib/llmProviders.ts`; routing is in `src/lib/aiProvider.ts`.

## Licence

Study content © The Joy in the Journey Bible Study Series. Afrikaans 1933/53, KJV
and WEB are listed as public domain in their source files. The isiXhosa text is
© 1975 Bible Society of South Africa; redistribution needs its permission.
