# ArchAmp

A Winamp-style media player for [Omarchy](https://omarchy.org): classic skins,
your local music and video, internet radio, and your friends' self-hosted stations,
all in one window. It can look like 1999 Winamp or match your Omarchy theme and
recolour itself live when you switch themes.

![ArchAmp on Tokyo Night](docs/tokyo-night-playing.png)

## What's in v0.1

| Feature | How it works |
| --- | --- |
| Classic Winamp main window, EQ, playlist, Milkdrop-style visuals | [Webamp](https://github.com/captbaritone/webamp) |
| Any classic Winamp skin (`.wsz`) | Import a file, or browse and one-click install from the **Winamp Skin Museum** (100,000+ skins) |
| **Omarchy Match** skin | Recolours the classic skin from `~/.local/state/omarchy/current/theme/colors.toml` and repaints within ~2 s of `omarchy-theme-set` |
| Local music | Scans your folders (default `~/Music`, `~/Videos`); mp3, flac, ogg, opus, m4a, wav and more |
| Local video | Opens in **mpv** in its own window (Hyprland tiles it) |
| Internet radio | Built-in stations plus search of 50,000+ stations via radio-browser.info, with live song titles |
| Friends' stations | Add any Icecast/Shoutcast/HTTP stream; share your list as a copy-paste code |
| Spotify / YouTube / Pandora | Not yet. The **Sources** tab is where they plug in next |

## Install on Omarchy

```bash
git clone https://github.com/jebjarrell1974-debug/archamp.git
cd archamp
./install.sh
```

`install.sh` installs any missing packages (`webkit2gtk-4.1 gtk3 mpv rust npm` and the
GStreamer codecs), builds a release binary and puts it in `~/.local/bin/archamp` with a
launcher entry. Then press `Super + Space` and type **ArchAmp**.

Prefer pacman? `cd packaging && makepkg -si`.

## Using it

- **Hub panel (right side)**: Library, Radio, Friends, Skins, Sources. `☰` in the title bar hides it for a pure Winamp look.
- **Double-click** any row to play it. Videos open in mpv.
- **Skins tab**: *Omarchy Match* follows your theme; *Classic Winamp* is the original; everything you install from the Museum appears under *Your skins*. Skins also show in Webamp's own right-click menu → Skins.
- **Friends tab**: paste the stream URL your friend gives you (for example `http://their-host:8000/live`). *Copy share code* puts your whole list on the clipboard so they can *Paste share code* on their side.
- Winamp hotkeys work (`X` play, `C` pause, `V` stop, `B` next, `Z` previous).

Settings live in `~/.config/archamp/config.json`; skins in `~/.local/share/archamp/skins/`.

### Hyprland tip

To make ArchAmp float like the real thing, add to `~/.config/hypr/hyprland.conf`:

```
windowrulev2 = float, class:^(archamp)$
windowrulev2 = size 1180 720, class:^(archamp)$
```

## How it's built

- **Tauri 2** (Rust backend + system WebKit), small and fast to start.
- A local media server bound to `127.0.0.1` with a random per-launch token serves your files to the player and proxies radio streams (adds CORS, strips ICY metadata, reports the current song).
- `src/palette.ts` is the recolour engine: greys follow the theme's background→foreground ramp so the bevels survive, and the classic green LCD becomes your accent colour.
- `src/sources.ts` is the plug-in list for future services.

## Developing

```bash
npm ci
npm run tauri dev      # hot-reloading dev app
npm test               # recolour engine tests
cd src-tauri && cargo test   # backend tests (media server, ICY, Omarchy, library, skins)
```

## Credits

Webamp by Jordan Eldredge (MIT). Skins from the Winamp Skin Museum belong to their authors.
Radio directory by radio-browser.info.
