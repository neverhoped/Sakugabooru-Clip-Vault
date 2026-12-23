<div align="center">

# Sakugabooru clip vault

A visual clip library for anime editing communities. Browse, search, and organize sakuga clips with a clean glassmorphism interface — no backend required.

**[Website](https://neverhoped.github.io/Sakugabooru-Clip-Vault/)** · **[Discord](https://discord.gg/6qNtYym7dD)** · **[Support](https://buymeacoffee.com/xayvis)**
</div>

---

## Overview

ClipVault is a static site built for my Discord Flow Archives that collect and share anime clips. Instead of clips getting lost in chat, they're organized in a browsable library with thumbnails, tags, and direct links.

All clip data lives in a single `data.json` file. Sakugabooru is used for the clips.

## Features

**Browsing**
- A draggable, endless wall of frames on the home page (WebGL)
- Browse by move, series, animator or character; every page and clip has its own link
- Search across names, series, characters, animators and tags
- Clips play on hover
- Save clips in your browser, copy the direct link, or jump to a random clip

**Player**
- Step one frame at a time, ¼× and ½× speed, time shown as seconds + frames (24 fps)
- Trails: the last drawings stay on screen, like onion skin
- Ink: see any clip as an impact frame
- Loop a part with In and Out, or let the Reel play clip after clip
- Keys: `Space` play, `←` `→` frame, `↑` `↓` clip, `T` trails, `K` ink, `I` `O` loop, `S` save, `/` search

**Clip management**
- Anyone can open Manage and add clips, but they are NOT saved to the site.
- To get a clip added, message me on Discord.
- To publish changes: Manage → Export, then replace `data.json` in this repository.

## Tech Stack

- Vanilla HTML, CSS and JavaScript (`index.html`, `style.css`, `app.js`, `wall.js`), no build step
- GitHub Pages for hosting
- `data.json` is fetched at runtime

New thumbnails work straight away. To give them light copies and a place on the wall, put the PNGs in `images/` and run:

```bash
pip install pillow && python tools/make_thumbs.py
```

## Contributing

This project is maintained for the Flow Archives community. If you'd like to contribute clips or suggest features, join the [Discord server](https://discord.gg/6qNtYym7dD).

## License

This project is provided as-is for community use.

---

Built by [xay.vis](https://buymeacoffee.com/xayvis)
