# VuloMail Developer Docs

Code-level documentation for developers who extend or maintain VuloMail, the free email and SMS delivery control center for WordPress.

Looking for how to *use* the plugin instead of extend it? See the [user guides](../user/README.md).

## Contents

| Area | Document | Covers |
|---|---|---|
| Architecture | [ARCHITECTURE](ARCHITECTURE.md) | **Start here.** Bootstrap, container, the delivery pipeline, hooks, REST, React. |
| Email | [EMAIL-DELIVERY](EMAIL-DELIVERY.md) | `wp_mail()` interception, message parsing, dispatch, failover, provider adapters |
| SMS | [SMS-AND-ALERTS](SMS-AND-ALERTS.md) | Dispatch, phone numbers, gateway adapters, alert triggers |
| Connections | [CONNECTIONS-AND-SECURITY](CONNECTIONS-AND-SECURITY.md) | Provider registry, saved connections, encryption, HTTP client, redaction |
| Logging | [LOGGING](LOGGING.md) | What a log row holds, privacy rules, retention, date formatting |
| Settings | [SETTINGS-SYSTEM](SETTINGS-SYSTEM.md) | The settings option, validation, the auto-saving form and its wire format |
| Admin app | [ADMIN-UI](ADMIN-UI.md) | React structure, routing, screens, zyra usage, header search |
| Diagnostics | [DIAGNOSTICS](DIAGNOSTICS.md) | The checks and how to add one |
| REST | [REST-API](REST-API.md) | Every route |
| Database | [DATABASE](DATABASE.md) | The log table and the options |
| Extending | [INTEGRATION-API](INTEGRATION-API.md) | Calling VuloMail, delegating another plugin's delivery to it, adding a provider, adding an alert |
| Quality | [TESTING](TESTING.md) | Unit tests, the end-to-end approach, linters, release |

## Conventions

- Namespace `VuloMail\`, PSR-4 from `classes/`. Global accessor `VuloMail()`.
- Text domain `vulomail`. Hooks are prefixed `vulomail_`. REST namespace `vulomail/v1`.
- PHP 7.4 syntax. No union types, constructor promotion, `match` or named arguments.
- VuloMail contains no code for any specific third-party or VuloLabs plugin. A plugin that wants VuloMail to deliver for it calls the public API from its own side ([INTEGRATION-API](INTEGRATION-API.md#delegating-delivery-from-your-plugin)). WooCommerce is the one exception: the SMS alerts listen to its hooks when it is active.
- Anything not listed in [INTEGRATION-API](INTEGRATION-API.md) is internal and may change.

## Developer guide

For environment setup, build commands and installing a built plugin on WordPress, see the repository's [DEVELOPER-DOC.md](../../../../DEVELOPER-DOC.md).
