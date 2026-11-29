import { invoke } from '@tauri-apps/api/core'

export async function notifySyncPush() {
  try {
    await invoke('sync_control', { payload: { command: 'push' } })
  } catch {}
}
