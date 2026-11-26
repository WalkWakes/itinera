// Wraps the Tauri updater. In a plain browser (dev preview) it reports "not available".
export type UpdateState =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'none'; version: string }
  | { kind: 'available'; version: string; notes: string; date?: string }
  | { kind: 'downloading'; version: string; pct: number }
  | { kind: 'ready'; version: string }
  | { kind: 'error'; message: string };

export const APP_VERSION = __APP_VERSION__;

const inTauri = () => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let pending: any = null;

export async function checkForUpdate(): Promise<UpdateState> {
  if (!inTauri()) return { kind: 'none', version: APP_VERSION };
  try {
    const { check } = await import('@tauri-apps/plugin-updater');
    const u = await check();
    if (!u) return { kind: 'none', version: APP_VERSION };
    pending = u;
    return { kind: 'available', version: u.version, notes: u.body ?? 'Bug fixes and improvements.', date: u.date };
  } catch (e) {
    return { kind: 'error', message: String(e) };
  }
}

export async function installUpdate(onProgress: (pct: number) => void): Promise<void> {
  if (!pending) return;
  let total = 0, got = 0;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await pending.downloadAndInstall((ev: any) => {
    if (ev.event === 'Started') total = ev.data.contentLength ?? 0;
    if (ev.event === 'Progress') { got += ev.data.chunkLength; if (total) onProgress(Math.round((got / total) * 100)); }
    if (ev.event === 'Finished') onProgress(100);
  });
  const { relaunch } = await import('@tauri-apps/plugin-process');
  await relaunch();
}
