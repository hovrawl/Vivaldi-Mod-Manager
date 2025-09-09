Vivaldi Mod Manager (Chrome Extension)

What it is
- A Manifest V3 extension for Vivaldi/Chromium that lets you install, enable/disable, export/import, and auto-inject user "mods" (scripts and styles) into matching websites.
- Web mods: Inject into websites via chrome.scripting.
- Vivaldi UI mods (new): Optional Native Messaging flow to backup and patch Vivaldi UI files using a user-installed helper. The extension orchestrates apply/dry-run/rollback with explicit user confirmation.

Mod format (JSON)
A mod is a JSON document conforming to this TypeScript type (see src/types.ts):

{
  "id": "example-mod",
  "name": "Example Mod",
  "version": "1.0.0",
  "description": "Colors the background red on example.com",
  "enabled": true,
  "match": {
    "include": ["https://*.example.com/*"],
    "exclude": []
  },
  "resources": [
    { "type": "css", "code": "body{ background:red !important }" }
  ],
  "updateUrl": "https://example.com/example-mod.json",
  "homepageUrl": "https://example.com/",
  "author": "You"
}

How to develop
1) Build
   - npm run build
   - Output will be in dist/. It includes manifest, HTML pages, and compiled JS files.

2) Load in Vivaldi/Chrome
   - Go to chrome://extensions
   - Enable Developer mode (top right)
   - Click "Load unpacked"
   - Select the dist folder

3) Use
   - Click the toolbar icon to open the popup.
   - Import a mod JSON file via the file input + Import button.
   - Toggle mods on/off.
   - Use Options page for detailed management or adding from URL.

Notes
- JS/CSS are injected via chrome.scripting after a tab finishes loading.
- If a resource has a url, the background fetches it and injects the resulting text, avoiding remote script tags.
- CSP on target sites can restrict behavior. Inserting CSS via chrome.scripting.insertCSS is generally reliable; executing scripts is done by injecting inline code into the page.
- Update checks by updateUrl can be added later. The scaffold includes fields but does not schedule checks yet.

Vivaldi UI Mods via Native Messaging (Windows)
- This repo includes a Native Messaging host manifest template at native-host/com.vivaldi.modmanager.json.
- You must build/install a native helper (EXE) that listens on stdio and performs:
  - locate Vivaldi install dir,
  - create timestamped backups,
  - inject references to ui/custom/mods.css and ui/custom/mods.js into the appropriate Vivaldi UI HTML/loader (per community guide),
  - write generated mods.css/mods.js contents,
  - rollback by restoring a backup.
- After installation, edit the manifest to replace __EXTENSION_ID__ with the loaded extension ID and place the manifest in the correct registry location:
  - HKCU\Software\Google\Chrome\NativeMessagingHosts\com.vivaldi.modmanager -> path to the manifest JSON
  - Vivaldi uses Chrome’s locations for Native Messaging.
- In Options, use the Vivaldi UI Mods section to Ping (check helper), Dry Run (preview changes), Apply (backup+patch), and Rollback.
- The extension requests nativeMessaging permission and will always prompt for confirmation before apply/rollback.

Project layout
- manifest.json: MV3 manifest.
- popup.html / src/popup.ts: Popup UI listing mods.
- options.html / src/options.ts: Full management page.
- src/types.ts: Mod schema/types and validation.
- src/storage.ts: chrome.storage.local persistence.
- src/modManager.ts: Core logic for managing mods.
- src/background.ts: Service worker that injects enabled mods on matching pages.
- scripts/copy-static.cjs: Copies manifest and HTML to dist and places compiled JS at expected locations.
