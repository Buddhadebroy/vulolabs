# Installation & Local Development Setup

Full setup guide for this repository — cloning, installing JS/PHP dependencies, and spinning up a local WordPress environment with Docker. For scaffolding a brand-new plugin's `composer.json`/PHPUnit bootstrap, see [DEVELOPER-DOC.md](DEVELOPER-DOC.md) instead; this file is about getting an existing checkout running.

Note: this `vulolabs/` directory is itself a **git submodule** of the parent `vulolabs-pro` repository. Everything below can be run either from inside this submodule directly (for free-plugin-only work) or from the parent repo root (which also picks up the `-pro` plugins via the same pnpm workspace) — the commands are the same either way, just run from the directory that contains the `plugins/` you want.

## 1. Prerequisites

| Tool | Version | Why |
|---|---|---|
| Node.js | `24` (see `.nvmrc`) | JS build tooling (`wp-scripts`, webpack, eslint) |
| pnpm | `10.34.1` (pinned via `packageManager` in `package.json`) | Workspace package manager — `npm`/`yarn` are blocked by a `preinstall` guard |
| PHP | `8.0`+ (some plugins require `8.1`; check each plugin's `composer.json` `require.php`) | Running Composer and PHPUnit on the host |
| Composer | 2.x | PHP dependency management, per-plugin (there's no root `composer.json`) |
| Docker | any recent version with `docker compose` | Backs `wp-env` (the WordPress/MySQL containers) and the phpMyAdmin sidecar |
| WP-CLI | optional, only if running `makepot`/`makejson` locally | Translation file generation |

Install pnpm via corepack (matches the pinned version automatically):

```bash
corepack enable
corepack use pnpm@10.34.1
```

## 2. Clone with submodules

If cloning fresh:

```bash
git clone --recurse-submodules <repo-url>
```

If you already have a clone without the submodule checked out:

```bash
git submodule update --init --recursive
```

This repository already being a submodule of `vulolabs-pro`: if you're working from the parent repo, its own clone instructions cover this `vulolabs/` checkout too — you don't need to do it twice.

## 3. Install JS dependencies (pnpm workspace)

Run once from whichever root you're working against (parent `vulolabs-pro/` or this `vulolabs/` submodule on its own):

```bash
pnpm install
```

This resolves and links every plugin under `plugins/*` (and, from the parent, `vulolabs/plugins/*` too) in one pass, including internal `workspace:*` dependencies. Re-run it whenever a `package.json` changes.

## 4. Install PHP dependencies (per plugin)

There is no root `composer.json` — each plugin manages its own dependencies, including the shared path-repository packages under `packages/php/` (`integrations`, `engagement`):

```bash
cd plugins/<plugin-slug>
composer install
```

Repeat for each plugin you're working on (`vulopilot`, `vulocart`, `vuloform`, `vulomail`, `vulobackup`, and the migrated `multivendorx`, `catalogx`, `moowoodle`, `notifima`). If a plugin's `composer.json` declares a `path` repository (`integrations`/`engagement`), Composer resolves it relative to the plugin — no extra setup needed as long as `vulolabs/packages/php/{integrations,engagement}` exists alongside the plugins.

If you later change code inside `packages/php/integrations` or `packages/php/engagement`, run `composer reinstall vulolabs/integrations` (or `vulolabs/engagement`) in every plugin that consumes it — `composer update` alone won't re-copy a changed `path` package once it's installed with `symlink: false`.

## 5. Local WordPress environment (Docker / wp-env)

Each plugin has its own `.wp-env.json` and a set of `env:*` scripts, run from inside that plugin's directory:

```bash
cd plugins/<plugin-slug>

pnpm run env:create    # first-time: starts wp-env + the MySQL-backed phpMyAdmin sidecar
pnpm run env:dev        # day-to-day: starts wp-env (with --update) + phpMyAdmin + storybook watch, if present
pnpm run env:start      # starts wp-env + phpMyAdmin without the storybook watcher
pnpm run env:stop       # stops wp-env and brings the phpMyAdmin container down
pnpm run env:restart    # restarts wp-env only
pnpm run env:clean      # resets the wp-env database/content, keeps containers
pnpm run env:destroy    # tears wp-env down completely and removes the local docker-compose.yml
```

Under the hood these wrap the workspace-root `wp-env` binary via `../../tools/scripts/wp-env.mjs`, and bring up a phpMyAdmin sidecar via `../../tools/scripts/docker-compose.mjs` + `docker compose up -d`. Ports are picked automatically from a pool (WordPress: 8888–8899, phpMyAdmin: 8080–8089) so multiple plugins can run side by side — the exact ports are printed to the console on start (`ℹ WordPress port …`, `✅ phpMyAdmin: http://localhost:…`).

Some Pro plugins (e.g. `multivendorx-pro`) mount their free-tier sibling as a second WordPress plugin automatically via `.wp-env.json`'s `plugins` array (`../../vulolabs/plugins/multivendorx`) — no extra step needed, it's wired into the config already.

If `wp-env start` only brings up MySQL and exits without a WordPress container, it's usually a zip-extraction failure on newer Node versions — delete any half-extracted `*.temp` folders under `~/.wp-env/<env>/` and retry.

## 6. Building

```bash
pnpm run build          # from a plugin dir: builds that plugin only
pnpm run watch           # watches and rebuilds on change
pnpm -r run build        # from the workspace root: builds every plugin
```

Builds are cached by `wireit` based on file hashes — if `pnpm build` appears to do nothing, that's wireit correctly skipping an unchanged build, not a bug. Build output lands in each plugin's `assets/` directory (gitignored).

## 7. Packaging a release zip

```bash
cd plugins/<plugin-slug>
pnpm run build:zip
```

This chains `pnpm install` → `readme` generation → `build:project` → `makepot`/`makejson` (translation files) → `release` (the actual zip, via `../../tools/scripts/release.mjs`). The release script copies the plugin into `release/<slug>/`, runs `composer install --no-dev --optimize-autoloader` there (absolutizing any `path`-repository URLs so they still resolve outside the plugin's own directory), and zips the result.

## 8. Linting

```bash
pnpm run lint             # lint:js + lint:css + lint:php, from the workspace root
pnpm run lint:fix          # auto-fix equivalents
```

Per-plugin PHP linting (from inside a plugin directory):

```bash
composer run-script phpcs   # check
composer run-script phpfix  # auto-fix
```

## 9. Tests

PHPUnit, per plugin:

```bash
cd plugins/<plugin-slug>
pnpm run test:php
```

This expects `tests/php/bootstrap.php` and `tests/php/phpunit-wp-config.php` to exist — if they don't yet for a given plugin, see [DEVELOPER-DOC.md](DEVELOPER-DOC.md)'s PHPUnit bootstrap template to scaffold them first.

There is no JS test runner (no Jest/Playwright/Cypress) configured in this workspace.

## Quick reference: full first-time setup

```bash
git clone --recurse-submodules <repo-url>
corepack enable && corepack use pnpm@10.34.1
pnpm install
cd plugins/<plugin-slug> && composer install
pnpm run env:create
pnpm run build
```
