# AI assistant setup (one time)

The AI assistant reads sketches, photos, marked-up screenshots and voice, and writes the design. It needs two free accounts and about 15 minutes, once. After that it works from the app on any phone, with no Claude chat limits. You pay only for what the AI uses (a few rupees per sketch).

AI සහායකයා වැඩ කරන්න එක පාරක් account දෙකක් හදන්න ඕනේ (විනාඩි 15ක් විතර). ඊට පස්සේ chat limit නැතුව phone එකෙන්ම පාවිච්චි කරන්න පුළුවන්. ගෙවන්නේ AI එක පාවිච්චි කරන ගාණට විතරයි.

## 1. Claude API key (Anthropic Console)
1. Open **console.anthropic.com** and sign up (use the company email).
2. **Billing** → add a small amount of credit (for example US$10) and set a **monthly spend limit** so the bill can never surprise you.
3. **API Keys** → **Create key** → name it `sp-furniture-studio` → copy the key (starts with `sk-ant-`). Keep it secret; do not put it in the app or on GitHub.

## 2. The AI server (Cloudflare Worker, free plan)
1. Open **dash.cloudflare.com** and sign up.
2. **Workers & Pages** → **Create** → **Create Worker** → name it `sp-ai` → **Deploy**.
3. **Edit code** → delete the sample code → paste everything from `worker/worker.js` in this GitHub project → **Deploy**.
4. Worker → **Settings** → **Variables and Secrets** → add two **Secrets**:
   - `ANTHROPIC_API_KEY` = the key from step 1.3
   - `APP_KEY` = any long password you make up (for example 20 random letters and numbers)
5. Copy the worker address shown at the top, for example `https://sp-ai.yourname.workers.dev`.

## 3. Connect the app
1. Open the app → **Materials & settings** → **AI server**.
2. **AI server address** = the worker address. **App key** = the same `APP_KEY` password.
3. Press **Test connection and key**. It should say "Connected. The app key is right and the AI is ready."
   - **Wrong app key**: the App key in the app is not the same text as `APP_KEY` on the worker. Type it again in both places (capital letters count). Spaces and line breaks around the key are ignored.
   - **No APP_KEY / no ANTHROPIC_API_KEY**: add the missing value in Cloudflare → the worker → Settings → Variables and secrets. Choose type **Secret** (not Text): a Text variable can be cleared when the repo deploys.
4. On each phone that uses the AI, enter the same two values once.

## Using it
- **Scan a sketch or BOQ** (Projects page, or the Items step): take a photo of each page. The AI reads it and makes the client details, rooms and every item. You check the list, then the project is built and runs through the normal steps. The photos stay with the project so each item can be checked against them (**Sketch** button in Design).
- **Design** tab → **AI assistant**.
- **Make a new design**: take a photo of a hand sketch with sizes written on it, or describe it (Sinhala or English), then **Send to AI**.
- **Change this cabinet**: press **Mark up this design**, draw on the picture where the change goes, say what you want ("මෙතනට drawer 2ක් දාන්න"), then **Send to AI**.
- Read the AI's answer, then **Apply**. **Undo AI change** puts it back.
- No internet or no server? Use **Quick change** (width 1200, shelves 4, drawers 3 ...). It works offline.

## Updating the AI server (needed for BOQ photos/PDFs and sofa/bed designs)
The BOQ reader for photos, scans and PDFs uses a new address on the server (`/boq`), and designs from pictures can now include sofas, beds and steel frames. If you set up the worker before December 2026, update it once:
1. Open the raw worker code: https://raw.githubusercontent.com/sphomepvtltd-eng/sp-furniture-studio/main/worker/worker.js and copy all of it.
2. Cloudflare dashboard → Workers & Pages → `sp-furniture-studio` → Edit code.
3. Select all the old code, paste the new code, then press Deploy.
Your secrets (ANTHROPIC_API_KEY and APP_KEY) stay as they are; you do not need to enter them again.

## Cost control
- The spend limit in the Anthropic Console is the hard stop.
- Model: `claude-sonnet-5-5` (set `MODEL` in the worker to change it).
- Photos are shrunk on the phone before sending, and the instructions are cached, which keeps each request cheap.
