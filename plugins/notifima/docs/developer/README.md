# Notifima Developer Docs

Code-level documentation for developers who extend or maintain Notifima, the free/base-tier WooCommerce back-in-stock notification plugin. It's a much smaller plugin than `multivendorx` (no `modules/` system, one custom table, ~30 hooks total, one React mount point).

Looking for how to *use* the plugin instead of extend it? See the [user guides](../user/README.md).

## Contents

| Area | Document | Covers |
|---|---|---|
| Architecture | [architecture.md](architecture.md) | **Start here.** Directory layout (`classes/`, `src/`, `templates/`), the bootstrap chain (waits on `woocommerce_loaded`, fires `notifima_loaded`), and a table linking each folder to the doc section that covers it. |
| Admin dashboard | [admin/dashboard.md](admin/dashboard.md) | The wp-admin `Notifima` page: menu/submenu tabs, the client-side tab switch, Products-list column/metabox/bulk-action integrations. |
| Subscription forms | [frontend/subscription-forms.md](frontend/subscription-forms.md) | The customer-facing "notify me" form: product-page injection, the `[notifima_subscription_form]` shortcode, two Gutenberg blocks. |
| REST | [api/api.md](api/api.md) | How to build a REST controller in this plugin's pattern (no shared base class). |
| Hooks | [filters-hooks/](filters-hooks/) | Every PHP action/filter hook and JS extension point this plugin defines, one heading per hook. |
| Container | [container.md](container.md) | The singleton + array-container + magic-accessor pattern this plugin's bootstrap uses. |
| Data store | [data-store.md](data-store.md) | The one custom `$wpdb` table (`notifima_subscribers`) plus the settings registries, and the versioned `Install.php` migration pattern. |
| Templates | [feature-override/](feature-override/) | The theme-override mechanism (`Utill::get_template()`) — only email templates are overridable here. |
| Pro extension points | [integration/pro-extension-points.md](integration/pro-extension-points.md) | How `notifima-pro` actually extends this plugin: no PHP coupling, just JS filters. |

## Conventions

- Text domain `notifima`. Hooks are prefixed `notifima_`. REST namespace `notifima/v1`.
- Global accessor `Notifima()`.
- No WooCommerce Analytics report integration.
- This plugin doesn't own `zyra`; that belongs in the submodule root.

## Developer guide

For environment setup, build commands and installing a built plugin on WordPress, see the repository's [DEVELOPER-DOC.md](../../../../DEVELOPER-DOC.md).
