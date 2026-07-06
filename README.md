# pi-statusline

Personal [pi](https://pi.dev) extension that adds a compact provider-neutral status line with model, thinking level, context usage, session cost, and eventually quota windows.

This is intended to replace a heavier `pi-better-openai` setup while avoiding custom footer ownership. It uses `ctx.ui.setStatus(...)` only.

## Local testing

From this checkout:

```bash
pnpm install
pnpm run check
pi -e .
```

Inside pi, reload after edits:

```txt
/reload
```

Debug the effective non-secret config:

```txt
/statusline-config
```

## Install locally

```bash
pi install /home/ub/side/pi-statusline
```

Then restart pi or run `/reload`.

## Config

Global config only:

```txt
~/.pi/agent/pi-statusline.json
```

Example:

```json
{
  "opencodeGo": {
    "workspaceId": "wrk_YOUR_WORKSPACE_ID"
  },
  "quotas": {
    "codex": true,
    "opencodeGo": true
  },
  "display": {
    "showProvider": true,
    "showThinking": true,
    "showContext": true,
    "showCost": true
  }
}
```

Secrets stay in environment variables, not JSON:

```bash
export OPENCODE_GO_AUTH_COOKIE='Fe26.2**...'
```

## Current output

Example:

```txt
openai-codex/gpt-5.5 (low) · 2.2%/272k · $0.030
```

## Status

Implemented:

- pi package skeleton
- global config loader
- compact formatter
- `ctx.ui.setStatus("pi-statusline", ...)`
- session/model/thinking/message/turn refresh hooks

Pending:

- Codex quota adapter
- OpenCode Go quota adapter
- final quota display format
