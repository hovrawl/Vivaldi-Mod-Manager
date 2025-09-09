import { ModManifest, ModsState, validateMod } from './types';
import { loadState, saveState } from './storage';

export async function listMods(): Promise<ModManifest[]> {
  return (await loadState()).mods;
}

export async function addOrUpdateMod(mod: ModManifest): Promise<void> {
  if (!validateMod(mod)) throw new Error('Invalid mod manifest');
  const state = await loadState();
  const idx = state.mods.findIndex(m => m.id === mod.id);
  if (idx >= 0) state.mods[idx] = mod; else state.mods.push(mod);
  await saveState(state);
}

export async function removeMod(id: string): Promise<void> {
  const state = await loadState();
  state.mods = state.mods.filter(m => m.id !== id);
  await saveState(state);
}

export async function setEnabled(id: string, enabled: boolean): Promise<void> {
  const state = await loadState();
  const mod = state.mods.find(m => m.id === id);
  if (!mod) throw new Error('Mod not found');
  mod.enabled = enabled;
  await saveState(state);
}

export async function importModsFromFile(fileText: string): Promise<number> {
  // Accept either a single ModManifest or array
  const parsed = JSON.parse(fileText);
  const mods: ModManifest[] = Array.isArray(parsed) ? parsed : [parsed];
  let count = 0;
  for (const mod of mods) {
    if (validateMod(mod)) {
      await addOrUpdateMod(mod);
      count++;
    }
  }
  return count;
}

export async function exportMods(): Promise<string> {
  const mods = await listMods();
  return JSON.stringify(mods, null, 2);
}

export function urlMatches(patterns: string[], url: string): boolean {
  return patterns.some(p => matchPatternToRegex(p).test(url));
}

function escapeRegex(s: string): string { return s.replace(/[.+^${}()|[\]\\]/g, '\\$&'); }
function matchPatternToRegex(pattern: string): RegExp {
  if (pattern === '<all_urls>') return /^.*$/;
  // MatchPattern spec: scheme "://" host path
  // Support wildcards '*' in host and path.
  let [schemeAndHost, ...pathParts] = pattern.split('/');
  const hasScheme = schemeAndHost.includes('://');
  let scheme = 'https?';
  let host = schemeAndHost;
  if (hasScheme) {
    const [sch, rest] = schemeAndHost.split('://');
    scheme = sch === '*' ? 'https?' : escapeRegex(sch);
    host = rest;
  }
  const path = '/' + pathParts.join('/');
  const hostRegex = escapeRegex(host).replace(/\\\*/g, '.*');
  const pathRegex = escapeRegex(path).replace(/\\\*/g, '.*');
  return new RegExp(`^${scheme}://${hostRegex}${pathRegex}$`);
}

export function isModApplicable(mod: ModManifest, url: string): boolean {
  const { include, exclude } = mod.match;
  const inc = include && include.length ? urlMatches(include, url) : true;
  const exc = exclude && exclude.length ? urlMatches(exclude, url) : false;
  return inc && !exc;
}
