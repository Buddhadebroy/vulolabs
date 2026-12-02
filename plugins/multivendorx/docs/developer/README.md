# MultiVendorX Developer Docs

Code-level documentation for developers who extend or maintain MultiVendorX, the free/base-tier WooCommerce multivendor marketplace plugin. Since this is the **base** plugin, several sections below describe the real mechanism itself rather than just how `multivendorx-pro` extends it.

Looking for how to *use* the plugin instead of extend it? See the [user guides](../user/README.md).

## Contents

| Area | Document | Covers |
|---|---|---|
| Architecture | [architecture.md](architecture.md) | **Start here.** Directory layout (`classes/`, `modules/`, `src/`), the bootstrap/module-loading chain, and a table linking each folder to the doc section that covers it. |
| Admin dashboard | [admin/dashboard.md](admin/dashboard.md) | The wp-admin `MultiVendorX` page: menu/submenu registration, the `multivendorx_submenus` filter, notification-count badges, hash-based tab routing. |
| Store dashboard | [frontend/store-dashboard.md](frontend/store-dashboard.md) | The vendor-facing store dashboard: page takeover, the REST-driven dashboard menu, the component-resolution chain. |
| REST | [api/api.md](api/api.md) | How to build a REST controller in this plugin's pattern, with real example controllers. |
| Hooks | [filters-hooks/](filters-hooks/) | Every PHP action/filter hook and JS/TS extension point this plugin defines, organized into domain tables. |
| Container | [container.md](container.md) | The singleton + array-container + magic-accessor pattern this plugin's bootstrap uses. |
| Data store | [data-store.md](data-store.md) | The `Utill::TABLES`/`MULTIVENDORX_SETTINGS`/`ACTIVE_MODULES_DB_KEY` registries, and the versioned `Install.php` migration pattern. |
| Templates | [feature-override/](feature-override/) | The theme-override mechanism (`Utill::get_template()`) and which templates are overridable. |
| Analytics | [analytics/reports.md](analytics/reports.md) | How this plugin corrects WooCommerce Analytics' own reports to exclude multi-vendor sub-orders from double-counting. |
| Dashboard modules | [integration/dashboard-component-registration.md](integration/dashboard-component-registration.md) | The module-registration conventions for this plugin's two mount points. |

## Conventions

- Text domain `multivendorx`. Hooks are prefixed `multivendorx_`. REST namespace `multivendorx/v1`.
- Global accessor `MultiVendorX()`.
- Module id = kebab-cased folder name, discovered via `classes/Modules.php`.

## Notes

`multivendorx-pro` only ever *extends* the mechanisms this plugin defines — its own docs describe the Pro side of a filter, not the filter's origin. If you're building something for the free `multivendorx` plugin itself (not a Pro add-on), start here, not there.

## Developer guide

For environment setup, build commands and installing a built plugin on WordPress, see the repository's [DEVELOPER-DOC.md](../../../../DEVELOPER-DOC.md).
