# Voice Quotes

Reply to the three seconds you mean. Drag over the waveform, preview the selection and send a reply. Tap its quote to hear just that passage.

[Watch the 13.6-second demo](VoiceQuotes.mp4) · [Download the project](https://github.com/dashnatn/telegram-voice-quotes/archive/refs/heads/main.zip)

<img src="preview.jpg" width="360" alt="Selecting a three-second passage">

## Try it

Unzip the project and open `index.html` in a recent browser. No build, server or Telegram account required.

1. Tap the waveform or the quotation mark beside Maya’s voice note.
2. Drag the handles to 0:06 and 0:09. Drag inside the selection to move it. Press play to check it.
3. Tap **Done**, type a reply and send. Play the blue reply’s quote.
4. Use the paperclip to try a local recording. This replaces the example and clears the replies. The browser decodes audio locally and keeps the conversation in memory.

For a portable file, run `python3 bundle.py VoiceQuotes.html` in the project directory.

The iPhone-style chat is an independent web prototype. The movie uses the working interface with a scripted camera, touch indicator and playback progress synchronized to the selected audio. It does not show a modified iOS build.

## Implementation

- `voice.js` validates ranges against one decoded AudioBuffer, extracts peaks and schedules playback with Web Audio. A quote stores message ID, inclusive start and exclusive end in seconds. Playback stops at the audio boundary even if the UI thread is busy.
- `demo.js` implements selection, draft, sending and replay. `sample.js` embeds the generated lake recording for offline use.
- `test.py` exercises both screen sizes, invalid ranges, dragging, preview, sending, playback termination and cancellation. Run with Python 3, Playwright and its Chromium browser installed.

## Telegram Web K experiment

[web-k.patch](web-k.patch) targets [this revision](https://github.com/TelegramOrg/Telegram-web-k/tree/9d427e76a688569596e495ab43873bf05513c45e). Run `git apply --check /path/to/web-k.patch` and then `git apply /path/to/web-k.patch` from that checkout. Open the context menu on an ordinary voice message, choose **Quote**, adjust the two sliders and confirm. The patch prepares a regular reply with a readable time range. The user still decides when to send. Patch application was checked against the source file. The full Telegram client has not been built or tested here.

The patch only covers the text fallback. For cross-client playback, resolve the original through the reply's peer and message IDs, validate bounds against the actual audio, and keep the readable range when the source becomes unavailable. Exclude expiring media and respect message permissions. No protocol changes or live messaging are included in the demo.

## Credits

[Telegram Web K chat pattern](https://github.com/TelegramOrg/Telegram-web-k/blob/9d427e76a688569596e495ab43873bf05513c45e/public/assets/img/pattern.svg) and client patch under GPLv3, see LICENSE. [Inter](https://rsms.me/inter/) under the SIL Open Font License. [Avatar](https://images.unsplash.com/photo-1534528741775-53994a69daeb) and [lake photo](https://images.unsplash.com/photo-1470770841072-f978cf4d019e) via Unsplash. Field sound and keyboard clicks generated with Sound. Fictional conversation.

## Motion capture

The portrait video keeps the whole device in frame. A rounded-rectangle displacement map refracts the chat through glass controls in Chromium. Other browsers use translucent, blurred surfaces. The keyboard and touch indicator are presentation layers in the recording. On a real phone the browser opens its system keyboard.

With Python 3.11+, Playwright Chromium and FFmpeg installed, run the following from the project root.

```sh
python3 studio/render.py
sh studio/export.sh
```

Frames are cached under `studio/take`. Use a fresh folder there after editing the UI. The capture uses the provided ten-second recording and a 6–9 second selection.

## Keyboard and mobile layout

The video uses a scripted English keyboard. Its letter previews, punctuation layout, word suggestions and clicks follow the frame numbers in [timing.json](studio/timing.json). The recording plays the quoted three seconds starting at 9.4 s. The close-up sounds are original samples, not system audio extracted from an iPhone.

Phones use the system keyboard and respect its sound settings. Desktop browsers with a fine pointer and no touch input add key feedback on physical key presses. The app uses [VisualViewport](https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport) to keep the input above a docked keyboard and [WebKit safe area insets](https://webkit.org/blog/7929/designing-websites-for-iphone-x/) around the display edges.

Run `python3 mobile_test.py` to check five portrait widths in Chromium with touch enabled and a simulated viewport reduction. This checks layout geometry, not a physical iOS keyboard or Safari.
