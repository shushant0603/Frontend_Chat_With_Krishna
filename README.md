# Krishna Gita Guide

Vite + React frontend for exploring the Bhagavad Gita and chatting with Krishna.

## Run locally

```bash
npm install
npm run dev
```

Set `VITE_API_BASE_URL` in a local `.env` file to the FastAPI backend URL. If it is not set, the frontend uses `http://127.0.0.1:8000`.

## Install as an app

Build and serve the app over HTTPS (or use `localhost` during development). On supported Chromium browsers, select **Install** in the navigation bar and accept the native prompt; the installed app opens fullscreen. In Safari on macOS, use **Share → Add to Dock**.

The service worker precaches the app shell and static Gita content. Reading cached content can work offline, but chat requests require the FastAPI backend and an internet connection.

Run `npm run build` to generate the production files in `dist/`.
