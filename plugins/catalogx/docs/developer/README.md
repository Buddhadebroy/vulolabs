# CatalogX Developer Docs

Code-level documentation for developers who extend or maintain CatalogX, the free/base-tier WooCommerce catalog-mode/enquiry/quote plugin.

Looking for how to *use* the plugin instead of extend it? See the [user guides](../user/README.md).

## Contents

| Area | Document | Covers |
|---|---|---|
| Architecture | [ARCHITECTURE](ARCHITECTURE.md) | **Start here.** Bootstrap, container, modules, hooks, REST, React. |
| Module system | [MODULES](MODULES.md) | `Catalog`, `Enquiry`, `Quote` — the three free-tier modules, how `catalogx-pro` plugs its own `Enquiry`/`Quote` extensions plus brand-new `Rules`/`Wholesale` modules into this plugin's own loader |
| Settings | [SETTINGS-SYSTEM](SETTINGS-SYSTEM.md) | Storage, the declarative settings-config pattern, real settings tabs |
| Database | [DATABASE](DATABASE.md) | `catalogx_enquiry`, `catalogx_rules`, `catalogx_messages` tables, `Installer.php` migrations |
| REST | [REST-API](REST-API.md) | The plugin-level dispatcher plus each module's own routes |

## Conventions

- Text domain `catalogx`. Hooks are prefixed `catalogx_`. REST namespace `catalogx/v1`.
- Global accessor `CatalogX()`.
- Every controller `extends \WP_REST_Controller` directly - there is no shared base REST controller class, same as the other plugins in this workspace.
- This plugin doesn't own `zyra`; that belongs in the submodule root.

## Developer guide

For environment setup, build commands and installing a built plugin on WordPress, see the repository's [DEVELOPER-DOC.md](../../../../DEVELOPER-DOC.md).
