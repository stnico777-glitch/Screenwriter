# TipTap Pages Extension Setup

The screenplay editor uses **TipTap Pages** (`@tiptap-pro/extension-pages`) for native page breaks and pagination. This requires a TipTap Pro subscription.

## 1. Get Your Access Token

1. Sign in at [cloud.tiptap.dev](https://cloud.tiptap.dev)
2. Go to **My features → Pro Extensions**
3. Copy your personal NPM token
4. Start a [trial or subscribe](https://cloud.tiptap.dev/v2/billing) if needed

## 2. Install the Package

From the `frontend` directory, run:

```bash
export TIPTAP_PRO_TOKEN=your-token-here
npm install --legacy-peer-deps
```

Or create a `.env.local` with `TIPTAP_PRO_TOKEN=your-token` and run:

```bash
npm install --legacy-peer-deps
```

The `--legacy-peer-deps` flag is needed due to React 19 peer dependency conflicts in the project.

## 3. Verify

After installation, `node_modules/@tiptap-pro/extension-pages` should exist. Start the dev server:

```bash
npm start
```

The editor will show Letter-format pages with screenplay-style page numbers (`— 1 —`, `— 2 —`, etc.).
