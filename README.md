# Clip Grabber for X

A lightweight Chrome extension that adds a download button to videos and GIFs on X (Twitter).

- **Videos** download as MP4 at the highest available quality.
- **GIFs** are converted locally and saved as real `.gif` files.
- Files are saved directly to your Downloads folder.
- No accounts, tracking, or analytics. Nothing is sent anywhere except X's own servers.

## Installation

1. Download or clone this repository.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select the project folder.
4. Refresh any open X tabs.

## Usage

Hover over a video or GIF and click the round download button in its top-right corner.
The button pulses while working, turns green when the download starts, and red if it fails.

## How it works

- `inject.js` reads the video links from the API responses X's web app already receives.
- If a link is missing, `background.js` falls back to X's public embed endpoint.
- GIFs (served by X as MP4) are re-encoded in an offscreen document using [gifenc](https://github.com/mattdesl/gifenc).

GIF settings (frame rate, maximum width, maximum length) are defined at the top of `offscreen.js`.

## Privacy

The extension collects no data. It has no analytics, accounts, or servers of its own. It only contacts X's servers (`x.com`, `video.twimg.com`, `cdn.syndication.twimg.com`) to find and download the media you choose.

## Building

Run `.\build.ps1` to create a zip ready for the Chrome Web Store.

## Disclaimer

This project is not affiliated with X Corp. Respect content creators' rights and only download media you are permitted to use.

## License

[MIT](LICENSE)
