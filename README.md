# Fabely

A local-first AI chat workspace built with Vue, Fastify, and SQLite.

## Build and run

Use Node.js 22.13 or newer. SQLite is provided by Node's built-in `node:sqlite` module.

```sh
npm install
npm run build
node dist/server.js
```

Open `http://127.0.0.1:4173`. The server binds to localhost by default.

Set `PORT` or `HOST` to override the listener, and `FABELY_DB` to choose the initial SQLite file. The database path can also be changed in Settings; switching databases leaves the existing file intact.

Add an OpenAI-compatible API URL and key in Settings before sending a chat. Keys and conversations are stored in the selected local SQLite database. Text documents up to 2 MB can be attached. Chat references are exposed to the model through the `read_chat` tool. The optional `run_command` tool is disabled by default and limited to read-only diagnostics; it asks for approval unless safe auto-approve is enabled.

## Development

```sh
npm run dev
npm run build
```

The production build contains the frontend under `dist/public` and the Fastify entry point at `dist/server.js`.
