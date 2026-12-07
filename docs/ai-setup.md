# AI assistant setup (one time)

The AI assistant reads sketches, photos, marked-up screenshots and voice, and writes the design. It needs two free accounts and about 15 minutes, once. After that it works from the app on any phone, with no Claude chat limits. You pay only for what the AI uses (a few rupees per sketch).

AI සහායකයා වැඩ කරන්න එක පාරක් account දෙකක් හදන්න ඕනේ (විනාඩි 15ක් විතර). ඊට පස්සේ chat limit නැතුව phone එකෙන්ම පාවිච්චි කරන්න පුළුවන්. ගෙවන්නේ AI එක පාවිච්චි කරන ගාණට විතරයි.

## Step 1. Claude API key (Anthropic Console)
1. On a computer or phone browser, open **console.anthropic.com** and sign in (or sign up with the company email).
2. **Settings → Billing**: add credit (for example US$10). Under **Limits**, set a monthly spend limit, so the bill can never go over it.
3. **API keys → Create key**. Name it `sp-furniture-studio`, then **copy** the key (it starts with `sk-ant-`). It is shown only once: paste it into a note until step 2. Never put it in the app or on GitHub.

## Step 2. Put the keys on the AI server (Cloudflare)
The AI server is the Cloudflare worker **sp-furniture-studio**. It already updates itself from GitHub; you only add two secrets, once.
1. Open **dash.cloudflare.com** and sign in.
2. **Workers & Pages** → click **sp-furniture-studio**.
3. **Settings** → **Variables and secrets** → **Add**:
   - Type **Secret** · Name `ANTHROPIC_API_KEY` · Value: the `sk-ant-` key from step 1.
4. **Add** again:
   - Type **Secret** · Name `APP_KEY` · Value: a password you make up, for example `SPhome2026narammala` (letters and numbers; write it down exactly).
5. Press **Deploy** (or **Save and deploy**).
6. At the top of the worker page, copy the address under **Domains & Routes**, for example `https://sp-furniture-studio.<your-name>.workers.dev`.

Both must be type **Secret**, not Text: a Text variable can be cleared when the code updates.

## Step 3. Connect the app (on every phone that uses the AI)
1. Open the app → **Settings** → **AI server**.
2. **AI server address**: paste the address from step 2.6.
3. **App key**: type the same password as `APP_KEY` (tick *Show the key while typing* to check it; capital letters count).
4. Press **Test connection and key**. It should say "✓ Connected. The app key is right and the AI is ready."

| The test says | What to do |
|---|---|
| Wrong app key | The app's key and Cloudflare's `APP_KEY` are different. Type the same text in both places. |
| The AI server has no APP_KEY | Step 2.4 is missing, or it was added as Text. Add it as **Secret**, then Deploy. |
| No ANTHROPIC_API_KEY | Step 2.3 is missing. |
| Could not reach the server | Check the address (must start with https://) and the internet. |
| Credit balance is too low (when sending) | Add credit in the Anthropic Console, step 1.2. |

## Using it
- **Scan a sketch or BOQ** (Projects page, or the Items step): take a photo of each page. The AI reads it and makes the client details, rooms and every item. You check the list, then the project is built and runs through the normal steps. The photos stay with the project so each item can be checked against them (**Sketch** button in Design).
- **Design** tab → **AI assistant**.
- **Make a new design**: take a photo of a hand sketch with sizes written on it, or describe it (Sinhala or English), then **Send to AI**.
- **Change this cabinet**: press **Mark up this design**, draw on the picture where the change goes, say what you want ("මෙතනට drawer 2ක් දාන්න"), then **Send to AI**.
- Read the AI's answer, then **Apply**. **Undo AI change** puts it back.
- No internet or no server? Use **Quick change** (width 1200, shelves 4, drawers 3 ...). It works offline.

## Cost control
- The spend limit in the Anthropic Console is the hard stop.
- Model: `claude-sonnet-5-5` (set `MODEL` in the worker to change it).
- Photos are shrunk on the phone before sending, and the instructions are cached, which keeps each request cheap.
