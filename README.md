# Alerty

Alerty watches scheduled jobs. A job calls a URL when it finishes. If that call is late, Alerty opens an incident and sends an alert.

This repository is the marketing site and the dashboard. The API, ping receiver, and alert delivery live in [backend-alertify](https://github.com/Pahari47/backend-alertify).

## Run it locally

You need Node.js 22 and a running API.

```bash
npm install
cp .env.example .env.local
npm run dev
```

`.env.example` points the app at `http://localhost:8000`. Open http://localhost:3000.

## Check

```bash
npm run lint
npm run build
```
