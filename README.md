# pi-statusline

Personal [pi](https://pi.dev) extension that adds a provider-neutral status line with model, thinking level, context usage, session cost, cache hit rate, and provider quota windows.

In the TUI it replaces the default footer via `ctx.ui.setFooter` with two lines: location, branch, and session name on top, the status line below. Other UI modes are not supported.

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
pi install /path/to/pi-statusline
```

Then restart pi or run `/reload`.

## Config

Global config only:

```txt
~/.pi/agent/pi-statusline.json
```

Example (both quota adapters default to enabled; the file is optional):

```json
{
  "opencodeGo": {
    "workspaceId": "wrk_YOUR_WORKSPACE_ID"
  },
  "quotas": {
    "codex": true,
    "opencodeGo": true
  }
}
```

Secrets stay in environment variables, not JSON:

```bash
export OPENCODE_GO_AUTH_COOKIE='Fe26.2**...'
```

## Quota adapters

Only the adapter matching the active model's provider is queried. Fetches are cached for 60 seconds (15 seconds after a failure); after three consecutive failures the last known value is shown with a `(stale)` suffix.

The Codex adapter fetches usage from the ChatGPT backend API, using credentials from the pi model registry (`openai-codex`) or `~/.pi/agent/auth.json`. The OpenCode Go adapter scrapes the dashboard usage page and needs `OPENCODE_GO_AUTH_COOKIE` plus `opencodeGo.workspaceId`.

## Output

Example:

```txt
openai-codex/gpt-5.5 (low) · 2.2%/272k · $0.030 CH97.3% · 5h: 84% ↺ 2h14m | weekly: 61% ↺ 3d6h
```

- `2.2%/272k`: context fill percentage and context window size
- `$0.030`: cumulative session cost
- `CH97.3%`: cache hit rate from the latest assistant message
- `5h: 84% ↺ 2h14m`: quota window, showing percent remaining and time until reset

Context fill and quota remaining are ANSI color coded by severity (green → yellow → red as headroom shrinks).

## Credits

The quota adapters borrow from prior art:

- Codex usage endpoints and refresh/stale handling from [pi-quota-status](https://gitlab.com/mjfuertesf/pi-quota-status)
- OpenCode Go dashboard scraping and parser-rot guard from [pi-go-bars](https://github.com/donrami/pi-go-bars)
- token expiry check and `data-slot` HTML fallback parsing from [opencode-quota](https://github.com/slkiser/opencode-quota)
