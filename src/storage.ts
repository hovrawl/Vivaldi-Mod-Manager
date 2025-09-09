import { ModsState, ModManifest } from './types';

const STORAGE_KEY = 'vivaldi_mod_manager_state_v1';

export async function loadState(): Promise<ModsState> {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  const state: ModsState = data[STORAGE_KEY] || { mods: [] };
  // ensure uniqueness by id
  state.mods = dedupeById(state.mods);
  return state;
}

export async function saveState(state: ModsState): Promise<void> {
  const copy: ModsState = { mods: dedupeById(state.mods) };
  await chrome.storage.local.set({ [STORAGE_KEY]: copy });
}

function dedupeById(mods: ModManifest[]): ModManifest[] {
  const map = new Map<string, ModManifest>();
  for (const m of mods) map.set(m.id, m);
  return [...map.values()];
}
