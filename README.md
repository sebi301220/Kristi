# Tap to Speak — Assistive PWA

A lightweight, offline-capable Progressive Web App for stroke survivors and non-verbal users to quickly communicate needs via large, high-contrast tiles with vibration, speech, and audible cues.

## Features
- **Tap to Speak** using the Web Speech API
- **Vibration** feedback (if supported)
- **Audible cue** (short beep) on tap
- **Accessibility toggles**: Full Screen, Big Text, High Contrast
- **Sticky output bar** shows the last phrase
- **Caregiver mode**: set panic call number, log taps, export CSV
- **PWA**: installable on iOS/Android; offline caching via Service Worker
- **No external icon assets** for tiles (inline SVG); PWA icons are bundled for offline use

## Customize
- Add/duplicate a `<button class="tile">` in `index.html` to create a new phrase (e.g., Bathroom)
- Adjust colors via `style="--tile-color:#HEX"` on each button
- Make text even larger by increasing sizes in `.big-text` section of `style.css`
- Preselect a specific voice by setting `voiceSelect.value` inside `populateVoices()` in `script.js`

## Panic Call
Set the caregiver phone number in the settings. Tapping the **I Need Help** tile will speak the phrase, vibrate strongly, and open a `tel:` link to initiate a call (mobile browsers).

## Install as PWA
1. Open `index.html` over HTTPS or with a local file server
2. Accept the install prompt or use browser menu (Add to Home Screen)
3. The app works offline after first load

## Notes
- Web Speech API support varies by browser; fallback shows phrases and plays the beep even if speech isn't available.
- Vibration is supported on many Android devices; iOS support can be limited.
