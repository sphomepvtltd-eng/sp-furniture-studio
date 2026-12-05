# Design JSON spec (v1)

One cabinet = one JSON object. The app's **Design file (JSON)** panel shows and loads this format. In Phase 3 the AI assistant reads a sketch, photo or voice description and writes this JSON; the engine then makes every part, cut list and cost. The AI never calculates parts itself.

All sizes are millimetres. Anything left out takes the default shown.

## Cabinet

| Key | Type | Default | Meaning |
| --- | --- | --- | --- |
| `name` | text | `"Cabinet"` | Name shown in lists |
| `qty` | number | 1 | How many to make |
| `W`, `H`, `D` | number | required | Outside width, height (including plinth), depth |
| `cols` | array of sections | one open section | Sections left to right (see below) |
| `doorFit` | `"overlay"` / `"inset"` | `"overlay"` | Fronts cover the carcass edges, or sit inside the openings |
| `gap` | number | 3 | Gap around each front |
| `grip` | `"handle"` / `"jgroove"` / `"bevel"` / `"gola"` / `"push"` / `"lip"` | `"handle"` | How fronts are opened |
| `gripH`, `gripD` | number | 25, 15 | J-groove height; groove or bevel depth |
| `golaH`, `lip` | number | 30, 20 | Gola channel height; door lip below the carcass |
| `plinthType` | `"board"` / `"legs"` / `"none"` | `"board"` | Plinth board between sides, adjustable legs + kick board, or none |
| `plinth`, `pSet` | number | 100, 60 | Plinth height; setback from the front |
| `back` | board id or `"none"` | `"m4"` | Back panel board |
| `backFix` | `"groove"` / `"nail"` | `"groove"` | Back in a groove, or nailed on |
| `gD`, `gSet`, `gClr` | number | 8, 10, 0.5 | Groove depth, distance from back edge, play added to back thickness |
| `joint` | `"confirmat"` / `"dowel"` / `"minifix"` | `"confirmat"` | Carcass fixing |
| `top` | `"full"` / `"rails"` | `"full"` | Full top panel or two rails under a worktop |
| `runner` | `"side"` / `"under"` | `"side"` | Drawer runner type |
| `rClr` | number | 13 | Runner clearance each side |
| `dBase` | `"groove"` / `"under"` | `"groove"` | Drawer base in a groove or nailed under |
| `bgD`, `bgUp` | number | 6, 10 | Drawer base groove depth and height from the bottom edge |
| `carc`, `door` | board id | `"m1"`, `"m2"` | Carcass board and front board |

## Section (`cols[]`)

| Key | Type | Meaning |
| --- | --- | --- |
| `w` | number | Inside width of the section; 0 = share the remaining width equally |
| `zones` | array of zones | Zones from the **bottom up** |

## Zone (`zones[]`)

| Key | Type | Meaning |
| --- | --- | --- |
| `type` | `"door"` / `"drawers"` / `"open"` | What fills the opening |
| `n` | number | Doors (1 or 2) or drawers (1 to 8) |
| `s` | number | Adjustable shelves (doors and open zones) |
| `h` | number | Opening height; 0 = auto. If no zone is auto, the top zone takes the remainder |
| `rail` | true / false | Hanging rail at the top of the zone |

A fixed shelf panel is placed between zones automatically. A partition is placed between sections automatically.

## Example: wardrobe with drawers bottom left and a hanging side

```json
{
 "name": "Wardrobe",
 "W": 1200, "H": 2100, "D": 600,
 "plinthType": "board", "plinth": 100,
 "grip": "jgroove", "door": "m5",
 "cols": [
  { "w": 0, "zones": [ { "type": "drawers", "n": 2, "h": 380 }, { "type": "door", "n": 1, "s": 3 } ] },
  { "w": 0, "zones": [ { "type": "door", "n": 1, "s": 1, "rail": true } ] }
 ]
}
```

## Rules for the AI (Phase 3)
- Use only the keys above. Leave out anything the sketch or the person did not give; defaults fill it.
- Measurements come from the person or the sketch, never guessed from a photo. If a needed size is missing, ask.
- Zones go bottom to top; sections go left to right.
- When changing an existing design, return the whole cabinet JSON with only the asked change made.
