import { listMods, setEnabled } from './modManager';
import { importModsFromFile, exportMods } from './modManager';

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
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = m.enabled;
    checkbox.addEventListener('change', async () => {
      await setEnabled(m.id, checkbox.checked);
      await render();
    });
    const span = document.createElement('span');
    span.className = 'mod-name';
    span.textContent = `${m.name} ${m.enabled ? '' : '(disabled)'} `;
    const small = document.createElement('span');
    small.className = 'muted';
    small.textContent = `v${m.version}`;
    div.append(checkbox, span, small);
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

document.getElementById('openOptions')!.addEventListener('click', () => {
  chrome.runtime.openOptionsPage();
});

render();
