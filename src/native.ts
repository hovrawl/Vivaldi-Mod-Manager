// Native messaging client for communicating with a local helper responsible for patching Vivaldi UI files.
// This module abstracts sending commands to the native host and receiving responses.
// Security/UX: We always show a confirmation dialog in Options UI before executing any destructive action.

export type NativeCommand =
  | { type: 'ping' }
  | { type: 'locateVivaldi' } // ask helper to find Vivaldi install dir and UI resources dir
  | { type: 'getState' } // fetch current patch state, backups available, injected files
  | { type: 'apply', payload: { modsBundle: ModsBundle } } // apply bundle (backs up originals if needed)
  | { type: 'rollback', payload: { backupId: string } } // restore from backup
  | { type: 'dryRun', payload: { modsBundle: ModsBundle } }; // report what would be changed

export type NativeResponse = {
  ok: boolean;
  error?: string;
  data?: any;
};

export type ModsBundle = {
  version: string; // manager version / timestamp
  files: Array<{ path: string; type: 'css' | 'js'; content: string }>; // relative paths inside Vivaldi resources to inject; content to add
  strategy: 'append-script-tags' | 'patch-bundle';
};

const NATIVE_HOST_NAME = 'com.vivaldi.modmanager';

function connect(): chrome.runtime.Port {
  return chrome.runtime.connectNative(NATIVE_HOST_NAME);
}

export function sendNative(cmd: NativeCommand): Promise<NativeResponse> {
  return new Promise((resolve) => {
    let resolved = false;
    const port = connect();
    const timer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        try { port.disconnect(); } catch {}
        resolve({ ok: false, error: 'Native host timeout or not installed' });
      }
    }, 10000);

    port.onMessage.addListener((msg) => {
      if (resolved) return;
      resolved = true;
      clearTimeout(timer);
      resolve(msg as NativeResponse);
      try { port.disconnect(); } catch {}
    });

    port.onDisconnect.addListener(() => {
      if (resolved) return;
      resolved = true;
      clearTimeout(timer);
      const e = chrome.runtime.lastError?.message || 'Disconnected';
      resolve({ ok: false, error: 'Native host disconnect: ' + e });
    });

    port.postMessage(cmd);
  });
}
