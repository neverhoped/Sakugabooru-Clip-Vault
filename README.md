<div align="center">

<a href="https://neverhoped.github.io/Sakugabooru-Clip-Vault/"><img src="docs/preview.webp" alt="The Clip Vault home page: a wall of anime frames fades in from ink, gets dragged, and a clip opens with an impact frame" width="100%"></a>

# Clip Vault

**516 anime clips for editors, ready to study frame by frame.**

### [Open the vault](https://neverhoped.github.io/Sakugabooru-Clip-Vault/)

[Join the Discord](https://discord.gg/6qNtYym7dD) · [Support the archive](https://buymeacoffee.com/xayvis)

</div>

Good clips get lost in chat. Clip Vault keeps the best ones from the **Flow Archives** Discord in one place: 154 series, sorted by move, series, character and animator, and played straight from [Sakugabooru](https://www.sakugabooru.com).

## Study every drawing

<img src="docs/player.webp" alt="The player showing a clip from Kanon with Trails turned on" width="100%">

The player is made for editors and animators.

- **Frame by frame:** step one frame at a time, or slow down to ½× or ¼×.
- **Trails:** the last drawings stay on screen, like onion skin on a light table.
- **Ink:** turn any clip into a black and white impact frame.
- **In and Out:** loop only the part you need.
- **Reel:** sit back while it plays clip after clip.

Time is shown the way animators write it: `9+14` means 9 seconds and 14 frames, at 24 frames a second.

## Find the right clip

| By move | By series |
|:---:|:---:|
| <img src="docs/moves.webp" alt="Slanted panels for fire, sword, impact frames, lightning, flying and more"> | <img src="docs/series.webp" alt="The series list with a clip preview next to the pointer"> |

<img src="docs/grid.webp" alt="The clip grid" width="100%">

- Search names, series, characters, animators and tags together, such as `sword naruto`.
- Hover over a clip to play it.
- Save favourites. They stay in your browser, no account needed.
- Copy the direct clip link for your editor, or share the page link with a friend.

## Keyboard

| Key | Does |
|:---|:---|
| <kbd>Space</kbd> | Play or pause |
| <kbd>←</kbd> <kbd>→</kbd> | One frame back or forward |
| <kbd>↑</kbd> <kbd>↓</kbd> | Previous or next clip |
| <kbd>T</kbd> | Trails |
| <kbd>K</kbd> | Ink |
| <kbd>I</kbd> <kbd>O</kbd> | Loop from here, loop to here |
| <kbd>S</kbd> | Save the clip |
| <kbd>/</kbd> | Search |
| <kbd>Esc</kbd> | Close the player |

## Get a clip added

Send it in the [Discord server](https://discord.gg/6qNtYym7dD). The **Manage** button on the site is open to everyone, but what you add there only exists in your own tab.

<details>
<summary><b>For the maintainer: adding clips and running the site</b></summary>

### Add clips

1. Open **Manage** on the site, then add, edit or paste clips.
2. Press **Export data.json**.
3. Replace `data.json` in this repository with the exported file.

Each clip looks like this:

```json
{
  "id": "c_1774270692775_izpi",
  "anime": "Naruto",
  "sceneType": "Action",
  "character": "Sasuke",
  "name": "Sasuke dashes with lightning",
  "thumbnail": "https://…/images/26.png",
  "discordLink": "https://www.sakugabooru.com/data/….mp4",
  "tags": ["Lightning", "Dash"],
  "addedAt": "2026-03-23"
}
```

`discordLink` is the clip link. Use a direct Sakugabooru link, because Discord links expire.

### Put new thumbnails on the wall

New thumbnails show up without this step. To give them fast, light copies and a place on the home page wall, put the PNGs in `images/` and run:

```bash
pip install pillow && python tools/make_thumbs.py
```

### Run it on your computer

```bash
python -m http.server
```

Then open `http://localhost:8000`.

### Files

| File | What it is |
|:---|:---|
| `index.html`, `style.css` | The page and its look |
| `app.js` | Browsing, search, the player and Manage |
| `wall.js` | The home page wall, one WebGL2 shader |
| `data.json` | Every clip |
| `wall.json`, `images/wall*.webp`, `images/thumbs/` | Made by `tools/make_thumbs.py` |

Plain HTML, CSS and JavaScript on GitHub Pages, with no build step.

</details>

## Credits

Built by [xay.vis](https://buymeacoffee.com/xayvis) for the Flow Archives community. Clips are hosted on Sakugabooru and belong to their studios and animators.
