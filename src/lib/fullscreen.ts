// Fullscreen for the desktop window (Tauri), with a browser fallback for the dev preview.
const inTauri = () => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

export async function setFullscreen(on: boolean) {
  try {
    if (inTauri()) {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      await getCurrentWindow().setFullscreen(on);
    } else if (on && !document.fullscreenElement) {
      await document.documentElement.requestFullscreen();
    } else if (!on && document.fullscreenElement) {
      await document.exitFullscreen();
    }
  } catch { /* not allowed right now (browsers need a click first) */ }
}
