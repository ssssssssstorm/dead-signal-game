# DEAD SIGNAL — UI style guide: "Field kit"

**Idea.** The whole interface is the survivor's own gear, laid over the world: olive canvas webbing and scratched
gunmetal frames, masking-tape labels stamped in stencil type, a pencil-and-ink field notebook, and an amber
radio receiver. It matches the game's story (chasing a dead radio signal) and the client's chosen world art
(style B: warm, outlined, slightly worn), so the UI reads as part of the world instead of a web page on top of it.

## Materials (one per job)
| Material | Used for | CSS |
|---|---|---|
| Gunmetal plate with corner screws | modals, dialogs, HUD belt, buttons | `.panel`, `.btn`, `--tx-metal` |
| Olive canvas webbing | modal bodies, joystick base, hotbar pouches | `--tx-canvas`, `.slot` |
| Masking tape + stencil stamp | every title / tab / label | `.tape`, `.ph`, font `--stamp` (Oswald, uppercase, grunge mask) |
| Field-notebook paper | objectives, journal, item notes, toasts (telex), dialogs | `--tx-paper`, font `--hand` (Caveat) for handwriting |
| Amber LCD | clock, day counter, weather glyph, LEDs | `#clock .cpanel`, `--amber`, `--lcd-bg` |
| Brass | compass dial, coins, primary actions | `#compass`, `.btn.pri` |
| Wood + nails | welcome sign only | `#welcome`, `--tx-wood` |

Textures are tiny tiles painted once at boot by `js/ui/kit.js` (`KIT.init()`) and exposed as CSS variables
(`--tx-*`). Nothing is downloaded.

## Palette (`css/ui.css :root`)
- Ink `#16150f`, olive `#3a3d2d` / `#262819` / `#545839`, metal `#3b4043` / `#6b7276` / `#1c1f21`.
- Tape `#d8c595` on ink `#2b2214`; paper `#e6dcc0`, pencil blue `#3b4a6b`.
- Signal amber `#ffb23e` (the only glowing colour: LCD, focus ring, "ready" pings), danger red `#d9462d`, ok green `#8fc552`.
- Rarity: common `#aaa597`, uncommon `#7cc552`, rare `#58a6ee`, epic `#f2a83a`, shown as a coloured corner tab + thin rim
  on slots/rows, never as a full background (keeps icons readable).

## Type
- **Oswald** (stamp): titles, tabs, button captions, numbers on the HUD. Uppercase, +0.06em tracking.
- **Caveat** (hand): notes the character writes — objectives, journal, item descriptions, dialog text.
- **Rubik** (body): everything that must be read fast — stats, prices, settings. `ui_pixel.css` swaps it for Tiny5.
- All fonts are SIL OFL 1.1 without Reserved Font Names (subset to Latin + Cyrillic; licences in `fonts/`).

## Icons
`js/ui/icons.js`: ~55 single-colour stencil glyphs on a 24×24 grid (even-odd paths, no strokes), coloured with
`currentColor`. Emoji in any game string are swapped for these icons by `glyphs()` / `glyphsHTML()`, so content
files can keep emoji and still render consistently on every phone. Add an icon: path in `ICO`, optional emoji in `EMO`.

## Components
- **HUD**: notebook objectives (top-left), receiver clock + LED for danger + weather glyph (top-right), brass compass,
  status belt (segmented HP/hunger bars, rank dog tag, coins, ammo), pouch hotbar with rarity tabs.
- **Touch**: canvas joystick with a metal ring; action buttons are metal caps with stencil icons; the E button pings amber when something can be used.
- **Modals**: metal frame → tape title → canvas body; tabs are tape strips; trader rows have price tags; crafting shows material chips.
- **Toasts**: telex paper strips; **dialog**: paper sheet with a Polaroid portrait; **achievements**: embroidered patches.
- **Death**: "signal lost" — static noise, scanlines, a stamped verdict; **menu**: drifting live world, oscilloscope that
  locks onto the carrier, frequency dial, author credit on tape, gear icon.

## Layout rules
- Base unit `--u` scales with the short side of the screen; everything is in `em` of it.
- Portrait (`body.narrow`): compass and toasts move to the bottom/right, objectives shrink to one line, hotbar wraps above the belt.
- Short landscape (`body.short`): notebook and belt tighten. Touch targets ≥ 44 px.
- Keep the world visible: HUD pieces hug corners, modals cap at ~92% of the screen.

## Performance rules
- No CSS `filter`, `backdrop-filter`, `box-shadow` animations or blur. Textures are static data-URL tiles.
- Looping animations only move pseudo-elements with `transform`/`opacity` (static on death screen, menu scope, E ping).
- `body.rec` (record mode) disables animations for deterministic screenshots.
