# VuloLabs

A monorepo of free WordPress plugins, built and released independently of one another. Each plugin follows the standard WordPress plugin layout (a main plugin file with the plugin header, `readme.txt` for the WordPress.org listing, `languages/` for translations, etc.) and can be zipped and installed on its own - nothing here depends on another plugin in this repo to activate or run.

## Plugins

| Plugin | Slug | What it does | Readme | Developer docs |
|---|---|---|---|---|
| VuloPilot | `vulopilot` | AI Operating System for WordPress - site monitoring, SEO/GEO scanning, security checks, and automation. Not WooCommerce-bound. | [plugins/vulopilot/README.md](plugins/vulopilot/README.md) | [plugins/vulopilot/docs/developer/README.md](plugins/vulopilot/docs/developer/README.md) |
| VuloCart | `vulocart` | AI-native, API-first commerce engine - cart, orders, checkout, products, as a headless-ready REST core. | [plugins/vulocart/README.md](plugins/vulocart/README.md) | [plugins/vulocart/docs/developer/README.md](plugins/vulocart/docs/developer/README.md) |
| VuloForm | `vuloform` | Drag-and-drop form builder with conditional logic, multi-step pages, file uploads, and webhooks. | [plugins/vuloform/README.md](plugins/vuloform/README.md) | [plugins/vuloform/docs/developer/README.md](plugins/vuloform/docs/developer/README.md) |
| VuloMail | `vulomail` | Email and SMS delivery control center - SMTP/transactional API sending with failover, logs and diagnostics. | [plugins/vulomail/README.md](plugins/vulomail/README.md) | [plugins/vulomail/docs/developer/README.md](plugins/vulomail/docs/developer/README.md) |
| VuloBackup | `vulobackup` | Database and file backups - schedules, retention, remote storage, integrity checks, restore and migration. | [plugins/vulobackup/README.md](plugins/vulobackup/README.md) | [plugins/vulobackup/docs/developer/README.md](plugins/vulobackup/docs/developer/README.md) |
| MultiVendorX | `multivendorx` | AI-powered WooCommerce multivendor marketplace solution. | [plugins/multivendorx/README.md](plugins/multivendorx/README.md) | [plugins/multivendorx/docs/developer/README.md](plugins/multivendorx/docs/developer/README.md) |
| CatalogX | `catalogx` | Turns a WooCommerce store into a catalog site with enquiries and quotes. | [plugins/catalogx/README.md](plugins/catalogx/README.md) | [plugins/catalogx/docs/developer/README.md](plugins/catalogx/docs/developer/README.md) |
| Notifima | `notifima` | Back-in-stock alerts plus stock data import/export for WooCommerce. | [plugins/notifima/README.md](plugins/notifima/README.md) | [plugins/notifima/docs/developer/README.md](plugins/notifima/docs/developer/README.md) |
| MooWoodle | `moowoodle` | Bridges WooCommerce and Moodle, selling Moodle courses as WooCommerce products. | [plugins/moowoodle/README.md](plugins/moowoodle/README.md) | [plugins/moowoodle/docs/developer/README.md](plugins/moowoodle/docs/developer/README.md) |

## Repository structure

```
vulolabs/
├── plugins/
│   ├── vulopilot/
│   ├── vulocart/
│   ├── vuloform/
│   ├── vulomail/
│   ├── vulobackup/
│   ├── multivendorx/
│   ├── catalogx/
│   ├── notifima/
│   └── moowoodle/
├── packages/            shared JS/TS packages used across plugins
├── tools/               shared webpack config + release/build scripts
├── patches/             pnpm patches for third-party dependencies
├── DEVELOPER-DOC.md      one-time environment setup + new-plugin bootstrap recipe
├── pnpm-workspace.yaml   unifies all plugins into one pnpm workspace
├── phpcs.xml.dist        shared PHPCS ruleset (WordPress-Extra + PHPCompatibility)
└── README.md
```

Environment setup, build commands (`pnpm install`, `pnpm run build`/`watch`, `composer dump-autoload`, `phpcs`, release zips) and the new-plugin bootstrap recipe are common to every plugin here and documented once in [DEVELOPER-DOC.md](DEVELOPER-DOC.md) - not repeated per plugin in this file. Installing a built plugin on a WordPress site is likewise standard (upload the zip, or `Plugins > Add New` on WordPress.org) and documented once per plugin in that plugin's own `README.md`/`readme.txt`, linked in the table above.

## Inside a plugin

Every plugin under `plugins/<slug>/` follows the same shape:

```
plugins/<slug>/
├── <slug>.php          main plugin file - plugin header, bootstrap
├── classes/            PHP source, PSR-4 autoloaded (singleton bootstrap class, Install, Rest, Utill, ...)
├── modules/             optional add-on modules (not every plugin has these)
├── src/                  React/TypeScript admin UI source
├── assets/               static/compiled frontend assets (all plugins); some also have a separate public/
├── languages/            .pot translation template
├── docs/
│   ├── developer/README.md   developer documentation index for this plugin
│   └── user/                  end-user documentation
├── tests/                PHPUnit (and Jest, where set up)
├── composer.json          PHP dependencies, PSR-4 mapping
├── package.json           JS dependencies, build scripts
├── webpack.config.js      build config for src/ → public/assets
├── config.php             plugin-specific constants
├── README.md              developer-facing readme, including WordPress.org-style installation steps (see table above)
└── readme.txt             WordPress.org plugin listing readme
```

`vulopilot`, `vulocart`, `multivendorx` and `catalogx` ship a `modules/` directory: each module is a self-contained folder with its own `Module.php`, discovered and toggled independently from the plugin's Modules settings page. `vulomail`, `vulobackup`, `vuloform`, `notifima` and `moowoodle` have no module system - all their code lives flat under `classes/`.

## WordPress.org compliance

Every plugin's `README.md`/`readme.txt` now has a Source Code section disclosing where the human-readable source for its compiled `assets/js/` bundles lives, per the [plugin directory guidelines on human-readable code](https://developer.wordpress.org/plugins/wordpress-org/detailed-plugin-guidelines/#4-code-must-be-mostly-human-readable).

**Open issue, not yet fixed:** `multivendorx`, `catalogx`, `notifima` and `moowoodle` each use a shared `Integrations\PluginInstaller` class that silently downloads, installs and activates VuloForm/VuloMail on an admin's first `admin_init` request, with no user prompt - a real guideline violation ("Changing Active Plugins"), documented as a known compliance issue in each of those plugins' `docs/developer/README.md`. This needs a code fix (WordPress 6.5+ Plugin Dependencies, or an explicit opt-in notice) before any of these four can be resubmitted to WordPress.org.
