# Contributing

Open a pull request from a fork. This repository does not take direct branches, and only the maintainer can push to or merge `main`.

## Before you start

The dashboard needs the API from [backend-alertify](https://github.com/Pahari47/backend-alertify). Follow the README, then run `npm run lint` and `npm run build`.

## Pull requests

1. Fork the repository.
2. Create the branch on your fork.
3. Open a pull request into `main`.
4. Say what changed for the person using the app, and how you checked it.

## Secrets

Do not commit `.env`, `.env.local`, tokens, or host configuration. Copy `.env.example` and keep the real values local.

If you find a secret in the repository, do not open a public issue. Contact the maintainer in private.
