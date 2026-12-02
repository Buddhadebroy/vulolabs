# Developer Doc: Installation, Setup & New-Plugin Bootstrap

Full guide for getting this repository running locally — installing JS/PHP dependencies, spinning up a local WordPress environment with Docker, building, testing — plus the recipe for scaffolding a brand-new plugin.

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

## 2. Install JS dependencies (pnpm workspace)

Run once from the repo root:

```bash
pnpm install
```

This resolves and links every plugin under `plugins/*` in one pass, including internal `workspace:*` dependencies. Re-run it whenever a `package.json` changes.

## 3. Install PHP dependencies (per plugin)

There is no root `composer.json` — each plugin manages its own dependencies, including the shared path-repository packages under `packages/php/` (`integrations`, `engagement`):

```bash
cd plugins/<plugin-slug>
composer install
```

Repeat for each plugin you're working on (`vulopilot`, `vulocart`, `vuloform`, `vulomail`, `vulobackup`, `multivendorx`, `catalogx`, `moowoodle`, `notifima`). If a plugin's `composer.json` declares a `path` repository (`integrations`/`engagement`), Composer resolves it relative to the plugin — no extra setup needed as long as `packages/php/{integrations,engagement}` exists alongside the plugins.

If you later change code inside `packages/php/integrations` or `packages/php/engagement`, run `composer reinstall vulolabs/integrations` (or `vulolabs/engagement`) in every plugin that consumes it — `composer update` alone won't re-copy a changed `path` package once it's installed with `symlink: false`.

## 4. Local WordPress environment (Docker / wp-env)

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

If `wp-env start` only brings up MySQL and exits without a WordPress container, it's usually a zip-extraction failure on newer Node versions — delete any half-extracted `*.temp` folders under `~/.wp-env/<env>/` and retry.

## 5. Building

```bash
pnpm run build          # from a plugin dir: builds that plugin only
pnpm run watch           # watches and rebuilds on change
pnpm -r run build        # from the workspace root: builds every plugin
```

Builds are cached by `wireit` based on file hashes — if `pnpm build` appears to do nothing, that's wireit correctly skipping an unchanged build, not a bug. Build output lands in each plugin's `assets/` directory (gitignored).

## 6. Packaging a release zip

```bash
cd plugins/<plugin-slug>
pnpm run build:zip
```

This chains `pnpm install` → `readme` generation → `build:project` → `makepot`/`makejson` (translation files) → `release` (the actual zip, via `../../tools/scripts/release.mjs`). The release script copies the plugin into `release/<slug>/`, runs `composer install --no-dev --optimize-autoloader` there (absolutizing any `path`-repository URLs so they still resolve outside the plugin's own directory), and zips the result.

## 7. Linting

```bash
pnpm run lint             # lint:js + lint:css + lint:php, from the workspace root
pnpm run lint:fix          # auto-fix equivalents
```

Per-plugin PHP linting (from inside a plugin directory):

```bash
composer run-script phpcs   # check
composer run-script phpfix  # auto-fix
```

## 8. Tests

PHPUnit, per plugin:

```bash
cd plugins/<plugin-slug>
pnpm run test:php
```

This expects `tests/php/bootstrap.php` and `tests/php/phpunit-wp-config.php` to exist — if they don't yet for a given plugin, see the PHPUnit bootstrap template below to scaffold them first.

There is no JS test runner (no Jest/Playwright/Cypress) configured in this workspace.

## Quick reference: full first-time setup

```bash
corepack enable && corepack use pnpm@10.34.1
pnpm install
cd plugins/<plugin-slug> && composer install
pnpm run env:create
pnpm run build
```

## Scaffolding a new plugin's composer.json

```
1. composer init \
  --name="vulolabs/plugin_name" \
  --description="..." \
  --author="VuloLabs <contact@vulolabs.com>" \
  --type="wordpress-plugin" \
  --homepage="https://vulolabs.com" \
  --stability="dev" \
  --license="GPL-2.0-or-later"

2. Add the autoloader manually:
   "autoload": {
       "psr-4": {
           "PluginNamespace\\": "classes/"
       }
   }

3. composer dump-autoload
4. composer config platform.php 8.0
5. composer require php

6. composer require --dev wp-coding-standards/wpcs:dev-develop
7. composer require --dev dealerdirect/phpcodesniffer-composer-installer:^1.0
8. composer require --dev phpcompatibility/phpcompatibility-wp:dev-master

   Add to composer.json:
   "scripts": {
       "phpcs":  "vendor/bin/phpcs . --standard=../../phpcs.xml.dist -p -s",
       "phpfix": "vendor/bin/phpcbf . --standard=../../phpcs.xml.dist -p"
   }

9.  composer require --dev phpunit/phpunit:9.6.x-dev
10. composer require --dev wp-phpunit/wp-phpunit:dev-master
11. composer require --dev yoast/phpunit-polyfills:^4.0@dev
12. composer require --dev brain/monkey:^2.0@dev

13. wp scaffold plugin-tests <slug>
    (generates bin/install-wp-tests.sh, tests/bootstrap.php, tests/test-sample.php)

14. bash bin/install-wp-tests.sh wordpress_test root '' localhost latest
15. ./vendor/bin/phpunit   (or: pnpm run test)
```

This covers only the Composer/PHPUnit side. Wiring the new plugin into `pnpm-workspace.yaml` (already covered - it's `plugins/*`), the release workflow's choice list, and the `package.json` script set is easiest by copying an existing plugin's `package.json`/`webpack.config.js`/`.wp-env.json` as a template rather than hand-rolling it.

## PHPUnit bootstrap template

`tests/php/bootstrap.php` (adjust the constant names/text domain/main file per plugin):

```php
<?php
/**
 * PHPUnit bootstrap file.
 *
 * @package PluginNamespace
 */

define( 'PLUGIN_DIR', dirname( __DIR__, 2 ) );
define( 'TEST_WC_DIR', dirname( PLUGIN_DIR, 3 ) . '/woocommerce' );

$_tests_dir = getenv( 'WP_TESTS_DIR' );

if ( ! $_tests_dir ) {
	$_tests_dir = rtrim( sys_get_temp_dir(), '/\\' ) . '/wordpress-tests-lib';
}

$_phpunit_polyfills_path = getenv( 'WP_TESTS_PHPUNIT_POLYFILLS_PATH' );
if ( false !== $_phpunit_polyfills_path ) {
	define( 'WP_TESTS_PHPUNIT_POLYFILLS_PATH', $_phpunit_polyfills_path );
}

if ( ! file_exists( "{$_tests_dir}/includes/functions.php" ) ) {
	echo "Could not find {$_tests_dir}/includes/functions.php, have you run bin/install-wp-tests.sh ?" . PHP_EOL;
	exit( 1 );
}

require_once "{$_tests_dir}/includes/functions.php";

function _manually_load_plugin() {
	require PLUGIN_DIR . '/plugin-main-file.php';
}
tests_add_filter( 'muplugins_loaded', '_manually_load_plugin' );

require "{$_tests_dir}/includes/bootstrap.php";
```

`tests/php/phpunit-wp-config.php`:

```php
<?php

$wordpress_dir = dirname( __DIR__, 2 ) . '/wordpress/';
if ( ! is_dir( $wordpress_dir ) ) {
	$wordpress_dir = dirname( __DIR__, 5 ) . '/';
}

define( 'ABSPATH', $wordpress_dir );
define( 'WP_DEFAULT_THEME', 'default' );
define( 'WP_DEBUG', true );
define( 'WP_DEBUG_LOG', true );

define( 'DB_NAME', getenv( 'WP_DB_NAME' ) ?: 'wordpress_test' );
define( 'DB_USER', getenv( 'WP_DB_USER' ) ?: 'root' );
define( 'DB_PASSWORD', getenv( 'WP_DB_PASS' ) ?: '' );
define( 'DB_HOST', 'localhost' );
define( 'DB_CHARSET', 'utf8' );
define( 'DB_COLLATE', '' );

$table_prefix = 'unit_';

define( 'WP_TESTS_DOMAIN', 'example.org' );
define( 'WP_TESTS_EMAIL', 'admin@example.org' );
define( 'WP_TESTS_TITLE', 'Test Blog' );
define( 'WP_PHP_BINARY', 'php' );
define( 'WPLANG', '' );
```
