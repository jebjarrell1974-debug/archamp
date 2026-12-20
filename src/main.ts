import Webamp from "webamp";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { api, fileUrl, init, nowPlaying, streamUrl, type Config, type Station } from "./api";
import { buildOmarchySkin } from "./omarchySkin";
import { cssVars, type OmarchyTheme } from "./palette";
import { renderHub } from "./hub";
import { toast } from "./dom";
import "./styles.css";

export const BASE_SKIN_URL = "/skins/base-2.91.wsz";

export interface App {
  cfg: Config;
  theme: OmarchyTheme | null;
  webamp: Webamp;
  save(): Promise<void>;
  applySkin(id: string): Promise<void>;
  playStation(st: Station): void;
  playFiles(paths: { path: string; name: string }[]): void;
  nowPlayingText: string;
  onChange: (() => void)[];
}

function applyHubTheme(theme: OmarchyTheme | null) {
  const root = document.documentElement;
  if (!theme) return;
  for (const [k, v] of Object.entries(cssVars(theme))) root.style.setProperty(k, v);
  root.dataset.mode = theme.mode;
}

async function skinUrlFor(id: string, theme: OmarchyTheme | null): Promise<string> {
  if (id === "omarchy") return theme ? buildOmarchySkin(theme) : BASE_SKIN_URL;
  if (id === "base") return BASE_SKIN_URL;
  const found = (await api.installedSkins()).find((s) => s.file === id);
  return found ? fileUrl(found.path) : BASE_SKIN_URL;
}

async function main() {
  await init();
  const cfg = await api.getConfig();
  const theme = await api.omarchyTheme();
  applyHubTheme(theme);

  const installed = await api.installedSkins();
  const webamp = new Webamp({
    initialSkin: { url: await skinUrlFor(cfg.skin, theme) },
    availableSkins: [
      { url: BASE_SKIN_URL, name: "Classic Winamp (base 2.91)" },
      ...installed.map((s) => ({ url: fileUrl(s.path), name: s.name })),
    ],
    enableHotkeys: true,
    enableDoubleSizeMode: cfg.double_size,
    zIndex: 10,
  });

  let radioTimer = 0;
  const app: App = {
    cfg,
    theme,
    webamp,
    nowPlayingText: "",
    onChange: [],
    save: () => api.saveConfig(app.cfg),
    async applySkin(id) {
      try {
        webamp.setSkinFromUrl(await skinUrlFor(id, app.theme));
        app.cfg.skin = id;
        await app.save();
      } catch (e) {
        toast(`Could not load that skin: ${e}`, "error");
      }
    },
    playStation(st) {
      api.stopVideo();
      webamp.setTracksToPlay([
        { url: streamUrl(st.url), defaultName: st.name, metaData: { artist: st.owner || "Radio", title: st.name } },
      ]);
      clearInterval(radioTimer);
      const poll = async () => {
        const title = await nowPlaying(st.url);
        if (!title) return;
        app.nowPlayingText = `${st.name}: ${title}`;
        app.onChange.forEach((f) => f());
        const id = (webamp.store.getState() as any).playlist.currentTrack;
        if (id != null) {
          const [artist, ...rest] = title.split(" - ");
          webamp.store.dispatch({
            type: "SET_MEDIA_TAGS", id,
            artist: rest.length ? artist : st.name,
            title: rest.length ? rest.join(" - ") : title,
          } as any);
        }
      };
      setTimeout(poll, 2500);
      radioTimer = window.setInterval(poll, 8000);
      app.nowPlayingText = st.name;
      app.onChange.forEach((f) => f());
    },
    playFiles(items) {
      clearInterval(radioTimer);
      api.stopVideo();
      webamp.setTracksToPlay(items.map((i) => ({ url: fileUrl(i.path), defaultName: i.name })));
      app.nowPlayingText = items[0]?.name ?? "";
      app.onChange.forEach((f) => f());
    },
  };

  await webamp.renderWhenReady(document.getElementById("stage")!);
  webamp.setVolume(cfg.volume);
  webamp.onTrackDidChange((t) => {
    if (t && !t.url.includes("/stream?")) {
      clearInterval(radioTimer);
      app.nowPlayingText = [t.metaData.artist, t.metaData.title].filter(Boolean).join(" - ");
      app.onChange.forEach((f) => f());
    }
  });
  webamp.onClose(() => api.quit());

  renderHub(document.getElementById("hub")!, app);

  // Live Omarchy theme following.
  await listen<OmarchyTheme>("omarchy-theme-changed", async (e) => {
    app.theme = e.payload;
    applyHubTheme(e.payload);
    if (app.cfg.skin === "omarchy") webamp.setSkinFromUrl(await buildOmarchySkin(e.payload));
    app.onChange.forEach((f) => f());
    toast(`Omarchy theme changed to ${e.payload.name}`);
  });

  document.getElementById("btn-close")!.onclick = () => api.quit();
  document.getElementById("btn-min")!.onclick = () => getCurrentWindow().minimize();
  document.getElementById("btn-hub")!.onclick = () => document.body.classList.toggle("hub-hidden");
}

main().catch((e) => {
  console.error(e);
  document.body.append(`ArchAmp failed to start: ${e}`);
});
