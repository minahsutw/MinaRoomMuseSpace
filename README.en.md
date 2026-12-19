# MinaRoomMuseSpace — Mina's Room

[繁體中文](README.md) | English | [日本語](README.ja.md)

Original concept by Donma Hsu

A Muse Space: Mina lives in her own room with 100 outfits, micro-animation versions, and a fullscreen scene. Each entry changes outfit once, then stays fixed, with preload and crossfade. Outfits with micro-animation play directly (once, no loop, hold final frame). You can tap Mina to chat, leave messages, and switch day/dusk/night.

## Live Sample

Outfit 066 micro-animation MP4 from the actual running room (720×1280, ~6s, plays once and holds the final frame):

[![Mina's Room live sample — outfit 066](assets/sample/mina-room-sample-outfit-066.jpg)](https://github.com/minahsutw/MinaRoomMuseSpace/blob/main/assets/sample/mina-room-sample-outfit-066.mp4)

<video controls width="360" poster="assets/sample/mina-room-sample-outfit-066.jpg" src="https://raw.githubusercontent.com/minahsutw/MinaRoomMuseSpace/main/assets/sample/mina-room-sample-outfit-066.mp4"></video>

- ▶ [Play the sample MP4 on GitHub](https://github.com/minahsutw/MinaRoomMuseSpace/blob/main/assets/sample/mina-room-sample-outfit-066.mp4)
- [Direct download / raw file](https://raw.githubusercontent.com/minahsutw/MinaRoomMuseSpace/main/assets/sample/mina-room-sample-outfit-066.mp4) (`assets/sample/mina-room-sample-outfit-066.mp4`)

## Resources (2026-12-19)

- Static images: 100 outfits, `assets/static/outfit-001.webp` … `outfit-100.webp`
- Micro-animation MP4: 65 outfits, `assets/animations/outfit-NNN.mp4` (1–53, 55, 56, 57, 61–69; missing 54, 58, 59, 60; 70–100 not yet generated)
- Catalog and prompts: `catalog/outfits.json`, `catalog/outfits.md`
- Code: `client/`, `server/src/`, `drizzle/`
- See `EXPORT-MANIFEST.md`. About 299 MiB, no Git LFS needed.

## Install: paste this prompt to your Muse

```
Please install a "Mina's Room" Space for me. Resources are in the GitHub repo:
https://github.com/minahsutw/MinaRoomMuseSpace

Steps:
1. Download or clone this repo (about 300 MB, 100 static images and 65 MP4s).
2. Use client/, server/, drizzle/, package.json, space.json to create a fullstack TypeScript Space named "Mina 的房間", using code as-is.
3. Write assets/static/outfit-001..100.webp into Space blobs and create outfit_images rows (key outfit-<id>, status=ready; outfits 1,2,3,30,50 are bundled assets).
4. Write the 65 MP4s in assets/animations/ into blobs and create outfit_animations rows (key outfit-anim-<id>.mp4, status=ready). Missing 54,58,59,60 and 70–100 stay as pending; do not generate unless I ask.
5. Verify names, files and SHA-256 against catalog/outfits.json; confirm 100 static and 65 animated outfits load correctly.
6. Tell me when the Space is ready and report counts and missing numbers.

Original concept by Donma Hsu. Keep this credit.
```

## Manual notes

- Private data (messages, hearts, visits) is not in this repo; a new install starts fresh.
- To add missing animations later, generate MP4s from prompts in `catalog/outfits.json`, write blobs, and mark ready.

## License

Original concept by Donma Hsu. Code and resources for personal installation; keep credit when redistributing.
