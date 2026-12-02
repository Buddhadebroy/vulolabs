# VuloLabs

A monorepo of free WordPress plugins, built and released independently of one another. Each plugin follows the standard WordPress plugin layout (a main plugin file with the plugin header, `readme.txt` for the WordPress.org listing, `languages/` for translations, etc.) and can be zipped and installed on its own - nothing here depends on another plugin in this repo to activate or run.

## Plugins

### VuloPilot — `vulopilot`
AI Operating System for WordPress - site monitoring, SEO/GEO scanning, security checks, and automation. Not WooCommerce-bound.
[Readme](plugins/vulopilot/README.md) | [Developer docs](plugins/vulopilot/docs/developer/README.md) | [User docs](plugins/vulopilot/docs/user/README.md)

### VuloCart — `vulocart`
AI-native, API-first commerce engine - cart, orders, checkout, products, as a headless-ready REST core.
[Readme](plugins/vulocart/README.md) | [Developer docs](plugins/vulocart/docs/developer/README.md) | [User docs](plugins/vulocart/docs/user/README.md)

### VuloForm — `vuloform`
Drag-and-drop form builder with conditional logic, multi-step pages, file uploads, and webhooks.
[Readme](plugins/vuloform/README.md) | [Developer docs](plugins/vuloform/docs/developer/README.md) | [User docs](plugins/vuloform/docs/user/README.md)

### VuloMail — `vulomail`
Email and SMS delivery control center - SMTP/transactional API sending with failover, logs and diagnostics.
[Readme](plugins/vulomail/README.md) | [Developer docs](plugins/vulomail/docs/developer/README.md) | [User docs](plugins/vulomail/docs/user/README.md)

### VuloBackup — `vulobackup`
Database and file backups - schedules, retention, remote storage, integrity checks, restore and migration.
[Readme](plugins/vulobackup/README.md) | [Developer docs](plugins/vulobackup/docs/developer/README.md) | [User docs](plugins/vulobackup/docs/user/README.md)

### MultiVendorX — `multivendorx`
AI-powered WooCommerce multivendor marketplace solution.
[Readme](plugins/multivendorx/README.md) | [Developer docs](plugins/multivendorx/docs/developer/README.md) | [User docs](plugins/multivendorx/docs/user/README.md)

### CatalogX — `catalogx`
Turns a WooCommerce store into a catalog site with enquiries and quotes.
[Readme](plugins/catalogx/README.md) | [Developer docs](plugins/catalogx/docs/developer/README.md) | [User docs](plugins/catalogx/docs/user/README.md)

### Notifima — `notifima`
Back-in-stock alerts plus stock data import/export for WooCommerce.
[Readme](plugins/notifima/README.md) | [Developer docs](plugins/notifima/docs/developer/README.md) | [User docs](plugins/notifima/docs/user/README.md)

### MooWoodle — `moowoodle`
Bridges WooCommerce and Moodle, selling Moodle courses as WooCommerce products.
[Readme](plugins/moowoodle/README.md) | [Developer docs](plugins/moowoodle/docs/developer/README.md) | [User docs](plugins/moowoodle/docs/user/README.md)

---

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

Environment setup, build commands (`pnpm install`, `pnpm run build`/`watch`, `composer dump-autoload`, `phpcs`, release zips) and the new-plugin bootstrap recipe are common to every plugin here and documented once in [DEVELOPER-DOC.md](DEVELOPER-DOC.md) - not repeated per plugin in this file. Installing a built plugin on a WordPress site is likewise standard (upload the zip, or `Plugins > Add New` on WordPress.org) and documented once per plugin in that plugin's own readme, linked above.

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
├── README.md              developer-facing readme, including WordPress.org-style installation steps
└── readme.txt             WordPress.org plugin listing readme
```

`vulopilot`, `vulocart`, `multivendorx` and `catalogx` ship a `modules/` directory: each module is a self-contained folder with its own `Module.php`, discovered and toggled independently from the plugin's Modules settings page. `vulomail`, `vulobackup`, `vuloform`, `notifima` and `moowoodle` have no module system - all their code lives flat under `classes/`.
