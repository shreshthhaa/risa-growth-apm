# Supabase setup (about 5 minutes, all copy-paste)

1. **New project**: supabase.com/dashboard → New project → name `risa-growth`, region **South Asia (Mumbai)**, any database password (click Generate) → Create. Wait ~1 minute.
2. **Function**: left menu **Edge Functions** → **Deploy a new function** → **Via Editor**.
   - Give it any name (for example `risa-copilot`; the live one is `hyper-responder`).
   - Delete the sample code, paste everything from `supabase/functions/risa-copilot/index.ts`, click **Deploy**.
3. **Turn off JWT check**: open the function → **Details** (or Settings) → switch **Verify JWT / Enforce JWT verification** OFF → Save.
4. **Gemini key**: get a new key at aistudio.google.com/apikey (Create API key → new project).
   In Supabase: **Edge Functions → Secrets** (or Project Settings → Edge Functions) → Add secret: name `GEMINI_API_KEY`, value = your key → Save.
   Never paste this key in chat.
5. **Connect the site**: copy the function URL (looks like `https://abcd1234.supabase.co/functions/v1/<function-name>`) into `functionUrl` in `js/config.js`.

No SQL is needed: the function creates its own table the first time it runs.
