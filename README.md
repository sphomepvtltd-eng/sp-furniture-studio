# SP Furniture Studio

Furniture design software for **SP Home Construction (Pvt) Ltd**, Narammala. Works like Polyboard: set a cabinet's size and layout, and the app produces the 3D view, drawings, cut list, cutting plan, assembly steps and cost.

It is an installable web app (PWA). After the first visit it works offline on a phone, tablet or laptop.

## How the app is used

**Home has two ways in.** *New project*: give the client details, then on Items tap *New design for this job* (or pick a standard item) for each item. *New design*: show a photo, Pinterest picture, sketch or BOQ, or just say it; when it is ready, *Send to a project* (an existing one, or a new one made there and then; the chat goes with it). When the items are final, Confirm, then Send and More (drawings, cut list, cutting plan, cost) for the workshop. The older Create form, Pinterest ideas and quick change are under *Other ways to design*.

The app opens on **Create**. Give the requirement any way: type, speak, a photo, a sketch, a Pinterest picture, a PDF or a BOQ file. The AI builds the design and shows the price; tap **OK** to keep it.

- **New idea**: saved as a quick idea, with no job needed. Check it, share it, or drop it.
- **Send to a job**: when the client says yes, a quick idea moves into a job (an existing one or a new one).
- **Add to job**: if a job is open, the design goes straight into it.
- **PDF / BOQ**: a BOQ file is read into a job, line by line.
- **More**: drawings, cut lists, cutting plans, cost and quotation for any design, at any time.

The bottom menu is **Jobs · Job · Create · More · Settings**.

A job has three steps: **Items → Confirm → Send**. The client details are on a card at the top of Items (tap *Edit details*), and tapping an item opens its design. **Areas** (Kitchen, Bedroom, Reception…) are optional: with one area, such as an office or an open space, the items are not grouped and no area is asked for. The room layout adds a **Layout** step only when it is turned on.

**Prices you can check**: tap an item's price to see what it is made of (boards, edge band, hardware, paint, foam, fabric, steel, labour and margin). When two items of the same size cost different amounts, a card at the top of Items says what differs. **SP Assistant** (the yellow ✦ button on every screen, and *Chat with SP Assistant* on Create) is a chat, like WhatsApp, kept with each job. Type, speak, or add a photo, sketch, PDF or BOQ. It remembers the conversation, designs with the SP workshop manual (SPH-SOP-2026-V2: boards, edges, hinges, the 3 mm door gap, standard sizes for pantries, wardrobes, desks, sofas and beds) plus *Settings → AI server → Our standards*, and answers with design cards: a picture, the size, the price, what changes, and *Use this* (with Undo). Ask for "3 options" to get budget, standard and premium. The AI server uses Claude Opus 5.6.

**Ask AI** (the yellow ✦ button on every job screen, and on the 3D view) opens a sheet right where you are: tap a ready question or say or type the problem, and the AI answers using the job's items and prices, shows what it would change and the new total, and changes it when you say yes (with Undo). **Ask or check** on Create also sends the whole job (every item, its price and its parts) to the AI: ask why a price is what it is, what to check, or for any change; it changes only what you ask, and Undo puts it back.

**Design proposal**: before the PDF is made, the proposal opens for editing. Tap any dashed text to change it: the title, a message to the client, a description under each item, the note under the prices, and a page of notes and terms. *Show prices* hides or shows every price. The texts are kept with the job.

## Install on a phone
1. Open the app link in Chrome (Android) or Safari (iPhone).
2. Android: menu (⋮) → **Add to Home screen** / **Install app**. iPhone: Share → **Add to Home Screen**.
3. Open it from the home screen like any app.

## What it does (Phase 1)
- **Layout**: sections side by side, each with zones stacked bottom to top. A zone is doors, drawers or open shelves, with an optional hanging rail. Tap a zone (in the layout map or the 3D view) to change it.
- **Fronts**: full overlay or inset; grips: handles, J-groove, back bevel, Gola channel, push-to-open, lip. Snap front heights to a module (default 100 mm).
- **Joinery**: back panel in a groove matched to the back board, confirmat / dowel / minifix carcass joints, plinth board or legs + kick board, drawer boxes with base in a groove and runner clearances.
- **Outputs**: 3D, front/section/drawer drawings, assembly sequence, machining per part, cut list (CSV), sheet cutting plan (guillotine nesting with kerf and grain), cost in LKR.
- **Design file (JSON)**: each cabinet is a JSON file you can copy, share or load. This is the format the AI assistant will write from sketches in Phase 3 (see `docs/design-spec.md`).

All prices are sample figures. Set supplier rates in **Materials & settings**.

## Phase 2 and 3 (added)
- **Panel saw cutting report** (OptiCut style): cutting list, summary, one page per cutting map with board placement, numbered cut order and offcuts.
- **Drilling sheets**: hinge cups, hinge plates, shelf pin rows, runner lines, in mm.
- **Part labels**: A4 3 × 8 sheets with QR codes. **Quotation** on SP Home letterhead.
- **AI assistant**: sketch, photo, marked-up screenshot, voice (Sinhala or English) → design. Needs the AI server: see `docs/ai-setup.md`. **Quick change** commands work offline.

## Phase 4 (added)
- **Steel frames**: table base, shelf rack, bed frame, box frame. Steel cut list, 6 m bar cutting plan, weight, powder coat area, welds, galvanising.
- **Upholstery**: sofa, armchair, headboard, bench. Ply frame parts (into the board cutting plan), foam cut list by density, fabric panels with seams and a roll layout in metres.
- **Outdoor**: an Outdoor switch on every item warns about MDF/melamine, ungalvanised steel and indoor foam, and adds stainless hardware notes. Marine ply and HDPE boards added.

## Client briefing (added)
- **Project → Overview**: client, site and room details, every item as a card with a small drawing, size, quantity and price, and one button to send a client proposal PDF (3D view, layout plan, item pages, prices).
- **Project → Room plan**: set the room size, doors and windows, then drag cupboards into place. Items snap to walls and to each other, turn in 90° steps, and wall units hang at a set height. "See the room in 3D" shows all items together.
- **Project → Import BOQ**: read a client BOQ from Excel, CSV or pasted text. Each furniture line becomes a suggested item (type, size, quantity) that you can tick, change and add. Non-furniture lines (painting, tiling and so on) are left out. Long kitchen runs are split into units of about 900 mm. "Ask AI to read" uses the AI server for difficult BOQs.
- **3D**: doors can be shown closed, open or hidden. Each single door can open left, right, up (lift-up flap) or down (drop-down flap).
- The design file (JSON) panel is now under More → Settings.

## Projects, rooms and BOQ materials (added)
- **Project → Projects**: start each job with the client name and project name (and its rooms, e.g. Kitchen, Bedroom 1, Living). Every project is saved separately on the phone; open one to see its items grouped by room, tap an item to open it in 3D. Projects can be copied or deleted.
- **Rooms inside a project**: each room has its own plan and 3D view; items can be moved between rooms. The client proposal has a layout page per room.
- **Offcuts**: all rooms and items of a project are nested on the same sheets, so offcuts are used inside the job. The cutting plan lists the usable offcuts left. Offcuts are not stored between projects.
- **Client BOQ from Excel, CSV, PDF or a photo**: PDFs and photos are read by the AI (`/boq` on the worker). The app reads rooms, items, sizes, quantities and material specs, matches each spec to the material stock (More → Settings → Material stock), and offers to add materials that are not in stock, asking only for what the BOQ does not say (sheet price and so on).

## Design ideas from Pinterest (added)
- AI tab → **Design ideas from Pinterest**: tap a type (sofa, bed, wardrobe, kitchen…) or type a search; Pinterest opens with matching designs.
- Download the picture you like (or screenshot it) and use Android's **Share → SP Studio** (installed app), or the Photo button. The picture lands in the AI tab with a ready prompt; add sizes and send.
- The AI now also makes sofas, armchairs, benches, headboards and steel frames (tables, racks, bed frames) from a picture, not only cabinets. Details it cannot model (curves, tufting, special legs) are listed in its reply.
- Phone speed: cut list, sheet maps, drawings and costs are drawn only when their tab is open, and number typing is batched, so editing stays quick on big projects.

## Start from a photo
On **Projects**, tap **Scan a sketch or BOQ** and take a photo of each page (or choose a PDF). Choose *Sketch or drawing* or *BOQ or item list*. The AI reads the sizes, rooms, quantities and material specifications, and fills in the client details it finds. Check the list, then the project is made and you go on from the Items step. The scanned pages stay with the project: open them from the Items step or the **Sketch** button on the 3D view to check each item against them.

## Paint and cushion costing
- **Settings → Paint and cushion work**: paint finishes with a price per sqft (e.g. 1K paint Rs 1000, 2K PU paint Rs 2000), and cushion work per sqft by foam density.
- **Design → Paint finish** on each board item: choose the paint and where it goes (fronts only, fronts + outer sides and top, or every board). The painted area is measured from the item's panels; the cost goes into the item price, cost sheet and material BOQ.

## Job flow (step by step)
The **Layout** step is optional: turn on *Plan the room layout* in Client → Rooms when the job needs items placed in each room and the room in 3D. New projects start without it.
An item made more than once (quantity above 1) can be split in Design → Size → *Change only some*: the chosen number becomes a separate item to change, the rest keep the design.
Every PDF and picture shows a preview of its pages before you download it or send it to WhatsApp; tap a page to see it full screen.

Each project runs through six steps, shown as a numbered bar at the top of **Job**. A **Next** button under each step leads on.
1. **Client**: client name, phone, project, site, notes, and the rooms.
2. **Items**: add the furniture for each room (or import the client BOQ, or make one with the AI). Tap an item to design it.
3. **Design**: build the item in 3D. Pinterest ideas for that item are shown here. Changes show at once but count only after **Apply**; **Undo** puts the item back. Leaving with changes not applied asks first.
4. **Layout**: place and turn the items in each room.
5. **Confirm**: checks (client, items, changes applied, layout, warnings), then **Confirm design**. Any later change shows that it needs confirming again.
6. **Output**: design proposal, quotation, 3D picture, cutting plan, material BOQ, cut list file, drilling sheets and part labels in one place.

## Project layout
```
index.html            app page
css/app.css           styles
js/families.js        steel frames, upholstery, outdoor rules
js/engine.js          design engine: layout, parts, joinery, nesting, cost (no DOM, testable in Node)
js/views.js           2D layout map and drawings (SVG)
js/app.js             interface, state, 3D view
vendor/three.min.js   three.js r128 (bundled so the app works offline)
sw.js, manifest.webmanifest, icons/   PWA files
docs/                 plan and design JSON spec
tests/                engine and AI server checks
worker/               AI server (Cloudflare Worker) and its settings
```

## Develop
No build step. Edit the files and open `index.html` through any static server, for example `npx serve .`.
Run the checks before every push:
```
node tests/engine.test.js
```
When app files change, bump `VERSION` in `sw.js` so installed phones update.

## Roadmap
See the master plan: Phase 1 board engine (this version) → Phase 2 production files (32 mm boring, labels, CNC DXF, quotation PDF) → Phase 3 own app + AI (sketch, photo, screenshot, voice) → Phase 4 upholstery, steel and outdoor families.
