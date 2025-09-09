import { listMods, addOrUpdateMod, removeMod, setEnabled, importModsFromFile, exportMods } from './modManager';
import { sendNative } from './native';

async function render() {
  const mods = await listMods();
  const root = document.getElementById('mods')!;
  root.innerHTML = '';
  if (!mods.length) {
    const p = document.createElement('p');
    p.className = 'muted';
    p.textContent = 'No mods installed yet.';
    root.appendChild(p);
  }
  for (const m of mods) {
    const div = document.createElement('div');
    div.className = 'mod';
    const header = document.createElement('div');
    header.className = 'header';
    const left = document.createElement('div');
    left.innerHTML = `<strong>${m.name}</strong> <span class="muted">v${m.version}</span>`;
    const controls = document.createElement('div');
    const enable = document.createElement('input');
    enable.type = 'checkbox';
    enable.checked = m.enabled;
    enable.title = 'Enable/Disable';
    enable.addEventListener('change', async () => { await setEnabled(m.id, enable.checked); });
    const removeBtn = document.createElement('button');
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', async () => { await removeMod(m.id); await render(); });
    controls.append(enable, removeBtn);
    header.append(left, controls);

    const meta = document.createElement('div');
    meta.className = 'muted';
    meta.textContent = m.description || '';

    div.append(header, meta);
    root.appendChild(div);
  }
}

document.getElementById('importBtn')!.addEventListener('click', async () => {
  const input = document.getElementById('fileInput') as HTMLInputElement;
  if (input.files && input.files[0]) {
    const text = await input.files[0].text();
    await importModsFromFile(text);
    await render();
  }
});

document.getElementById('exportBtn')!.addEventListener('click', async () => {
  const json = await exportMods();
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  chrome.downloads.download({ url, filename: 'vivaldi-mods.json', saveAs: true });
});

document.getElementById('addFromUrl')!.addEventListener('click', async () => {
  const input = document.getElementById('urlInput') as HTMLInputElement;
  const url = input.value.trim();
  if (!url) return;
  try {
    const resp = await fetch(url);
    const mod = await resp.json();
    await addOrUpdateMod(mod);
    await render();
  } catch (e) {
    alert('Failed to fetch mod: ' + (e as Error).message);
  }
});

// Native section handlers
function setStatus(text: string) {
  const el = document.getElementById('nativeStatus');
  if (el) el.textContent = text;
}

async function buildBundle() {
  // For now, we bundle all enabled mods as a single injected file reference for Vivaldi UI index.html.
  // In future we can map to specific Vivaldi UI files.
  const mods = await listMods();
  const enabled = mods.filter(m => m.enabled);
  const css = enabled.flatMap(m => m.resources.filter(r => r.type === 'css' && r.code).map(r => r.code!)).join('\n');
  const js = enabled.flatMap(m => m.resources.filter(r => r.type === 'js' && r.code).map(r => r.code!)).join('\n');
  const files: any[] = [];
  if (css) files.push({ path: 'ui/custom/mods.css', type: 'css', content: css });
  if (js) files.push({ path: 'ui/custom/mods.js', type: 'js', content: js });
  return { version: String(Date.now()), files, strategy: 'append-script-tags' as const };
}

(document.getElementById('nativePing') as HTMLButtonElement)?.addEventListener('click', async () => {
  setStatus('Pinging helper...');
  const resp = await sendNative({ type: 'ping' });
  setStatus(resp.ok ? 'Helper OK' : 'Helper not available: ' + resp.error);
});

(document.getElementById('nativeDryRun') as HTMLButtonElement)?.addEventListener('click', async () => {
  if (!confirm('Run a dry-run to preview changes to your Vivaldi installation?')) return;
  setStatus('Preparing bundle...');
  const modsBundle = await buildBundle();
  const resp = await sendNative({ type: 'dryRun', payload: { modsBundle } });
  setStatus(resp.ok ? 'Dry run result: ' + JSON.stringify(resp.data) : 'Error: ' + resp.error);
});

(document.getElementById('nativeApply') as HTMLButtonElement)?.addEventListener('click', async () => {
  if (!confirm('Apply changes to your Vivaldi installation? A backup will be created.')) return;
  setStatus('Preparing bundle...');
  const modsBundle = await buildBundle();
  const resp = await sendNative({ type: 'apply', payload: { modsBundle } });
  setStatus(resp.ok ? 'Applied. Backup: ' + (resp.data?.backupId || 'unknown') : 'Error: ' + resp.error);
});

(document.getElementById('nativeRollback') as HTMLButtonElement)?.addEventListener('click', async () => {
  const id = (document.getElementById('rollbackId') as HTMLInputElement)?.value?.trim();
  if (!id) { alert('Enter a backup id'); return; }
  if (!confirm('Rollback Vivaldi to backup ' + id + '?')) return;
  setStatus('Rolling back...');
  const resp = await sendNative({ type: 'rollback', payload: { backupId: id } });
  setStatus(resp.ok ? 'Rollback complete' : 'Error: ' + resp.error);
});

render();
