# Invoice Generator Pro

Invoice Generator Pro is a professional invoice and quotation builder built with TanStack Start, React, Vite, and Tailwind CSS. It helps create invoices, manage client details, preview documents, and export polished PDFs from the browser.

## Features

- Create invoices and quotations
- Live invoice preview
- PDF download and print support
- Invoice status tracking
- Business profile defaults
- Default currency, tax/GST, due days, notes, and bank details
- Local browser storage with demo data
- Backup export and import from settings
- Netlify-ready deployment setup

## Tech Stack

- React 19
- TanStack Start
- TanStack Router
- TanStack Query
- Vite
- Tailwind CSS
- Radix UI
- Zustand
- React PDF
- Netlify

## Getting Started

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local app:

```text
http://127.0.0.1:5173
```

If that port is busy, Vite may start on another port such as `5174`.

## Build

Create a production build:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

## Lint

Run lint checks:

```bash
npm run lint
```

Format the project:

```bash
npm run format
```

## Deployment

The project is configured for Netlify.

Netlify build settings:

```text
Build command: npm run build
Publish directory: dist/client
```

The Netlify TanStack Start Vite plugin generates the required SSR function output during build.

## Project Structure

```text
src/
  components/
    invoice/
    layout/
    ui/
  lib/
  routes/
  router.tsx
  server.ts
  start.ts
  styles.css
```

## Notes

- Invoice data is stored locally in the browser.
- Settings apply to newly created invoices and quotations.
- Export a backup from Settings before clearing browser data.

Developed by Muhammed Hammad S

Powered by Aetherion Labs

---

*Founder of [PaperPlanePDF.me](https://paperplanepdf.me), an advanced PDF editor. Use it for free without signing in; some advanced features require an account, with 10 free OCR/AI uses per day.*
