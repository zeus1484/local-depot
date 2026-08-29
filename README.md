# local-depot

A lightweight local artifact depot: a small REST API and web UI to register,
list, and inspect package artifacts. Useful as a minimal, self-contained
"private registry" for local development.

## Requirements

- Node.js >= 20 (developed against Node 22)

## Getting started

```bash
npm install       # install dependencies
npm start         # start the server on http://localhost:3000
npm run dev       # start with auto-reload (node --watch)
npm test          # run the test suite (node:test)
npm run lint      # run eslint
```

Then open http://localhost:3000 to publish and browse artifacts through the UI.

## Configuration

| Variable        | Default              | Description                                  |
| --------------- | -------------------- | -------------------------------------------- |
| `PORT`          | `3000`               | Port the HTTP server listens on              |
| `HOST`          | `0.0.0.0`            | Host/interface to bind                       |
| `DEPOT_STORAGE` | `./data/depot.json`  | JSON file used to persist published artifacts |

## API

| Method | Path                   | Description                             |
| ------ | ---------------------- | --------------------------------------- |
| GET    | `/api/health`          | Health check + artifact count           |
| GET    | `/api/packages`        | List all published artifacts            |
| GET    | `/api/packages/:name`  | List versions of a single artifact      |
| POST   | `/api/packages`        | Publish `{ name, version, description }` |

Example:

```bash
curl -s -X POST http://localhost:3000/api/packages \
  -H 'Content-Type: application/json' \
  -d '{"name":"my-lib","version":"1.0.0","description":"demo"}'

curl -s http://localhost:3000/api/packages
```

Artifacts are immutable: re-publishing the same `name@version` returns `409`.
