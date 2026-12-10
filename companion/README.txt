POTC LOCAL CHARACTER EXPORTER 0.3 (unofficial)

1. Extract this ZIP to a permanent folder on your computer.
2. In Chrome open chrome://extensions/ and enable Developer mode.
3. Click Load unpacked and select the extracted folder containing manifest.json.
4. Open https://potc.quin69.tv/hideout and sign in normally.
5. Click Extensions > POTC Local Character Exporter. Optionally enter a label, then click Export my character.
6. Open index.html and click Import HAR / companion JSON. Choose the downloaded POTC-character-snapshot.json.

This extension is read-only. It requests only the four observed character GET endpoints and the public content pack, using the browser's existing same-origin session. It does not read browser cookies or tokens, submit game actions, spend currency, or send your data to a third party. It only runs when explicitly clicked on the POTC site. No Twitch site permission is needed.

The extension has not been tested against a live authenticated POTC session. The game may require additional request headers, or its API may change. If it fails, use the builder's local HAR importer instead. Chrome: F12 > Network > Preserve log > refresh POTC > export HAR (sanitized, with response content). Never share an unsanitized HAR. The game can impose its own rules on third-party tooling; check them before use. Uninstall the extension anytime at chrome://extensions/.
