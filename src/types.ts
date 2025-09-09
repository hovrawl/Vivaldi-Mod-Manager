export type ModResource = {
  type: 'css' | 'js';
  code?: string; // inline code
  url?: string;  // remote URL to fetch code (CSP may block; background should fetch and inject)
};

export type ModMatch = {
  include: string[]; // match patterns (e.g., https://*.example.com/*)
  exclude?: string[]; // optional exclude patterns
};

export type ModManifest = {
  id: string;             // unique ID (preferably stable)
  name: string;
  version: string;        // semver string
  description?: string;
  enabled: boolean;
  match: ModMatch;        // where to apply
  resources: ModResource[]; // list of resources to inject
  updateUrl?: string;     // optional endpoint returning ModManifest to update from
  homepageUrl?: string;   // info page for the mod
  author?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type ModsState = {
  mods: ModManifest[];
};

export function validateMod(mod: any): mod is ModManifest {
  if (!mod || typeof mod !== 'object') return false;
  const hasBasics = typeof mod.id === 'string' && typeof mod.name === 'string' && typeof mod.version === 'string';
  const hasEnabled = typeof mod.enabled === 'boolean';
  const matchOk = mod.match && Array.isArray(mod.match.include);
  const resourcesOk = Array.isArray(mod.resources) && mod.resources.every((r: any) => r && (r.type === 'css' || r.type === 'js'));
  return !!(hasBasics && hasEnabled && matchOk && resourcesOk);
}
