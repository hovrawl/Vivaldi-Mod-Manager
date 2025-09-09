import { listMods, isModApplicable } from './modManager';
import { ModManifest } from './types';

chrome.runtime.onInstalled.addListener(async () => {
  // Future: seed with example mod
});

chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.status !== 'complete' || !tab.url) return;
  const mods = await listMods();
  const enabledMods = mods.filter(m => m.enabled && isModApplicable(m, tab.url!));
  if (!enabledMods.length) return;
  for (const mod of enabledMods) {
    await applyModToTab(mod, tabId);
  }
});

async function applyModToTab(mod: ModManifest, tabId: number) {
  for (const res of mod.resources) {
    if (res.type === 'css') {
      if (res.code) {
        await chrome.scripting.insertCSS({ target: { tabId }, css: res.code });
      } else if (res.url) {
        // Fetch and inject. Note: CSP of target site may affect remote fetches; we fetch in SW then insert as code.
        const css = await (await fetch(res.url)).text();
        await chrome.scripting.insertCSS({ target: { tabId }, css });
      }
    } else if (res.type === 'js') {
      if (res.code) {
        await chrome.scripting.executeScript({ target: { tabId }, func: (code) => {
          const s = document.createElement('script');
          s.textContent = code;
          document.documentElement.appendChild(s);
          s.remove();
        }, args: [res.code] });
      } else if (res.url) {
        const js = await (await fetch(res.url)).text();
        await chrome.scripting.executeScript({ target: { tabId }, func: (code) => {
          const s = document.createElement('script');
          s.textContent = code;
          document.documentElement.appendChild(s);
          s.remove();
        }, args: [js] });
      }
    }
  }
}
