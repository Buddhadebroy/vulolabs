# VuloForm Developer Docs

Code-level documentation for developers who extend or maintain VuloForm, the free standalone form builder for WordPress. It needs no other plugin, no account and no build step on the public site.

Looking for how to *use* the plugin instead of extend it? See the [user guides](../user/README.md).

## Contents

| Area | Document | Covers |
|---|---|---|
| Architecture | [ARCHITECTURE](ARCHITECTURE.md) | **Start here.** Bootstrap, the service container, folder layout, request flow |
| Form schema | [FORM-SCHEMA](FORM-SCHEMA.md) | The versioned form schema, field types, conditions, calculations |
| Submissions | [SUBMISSIONS](SUBMISSIONS.md) | The processing pipeline, spam protection, file uploads, retention |
| Notifications | [NOTIFICATIONS-AND-WEBHOOKS](NOTIFICATIONS-AND-WEBHOOKS.md) | Email, SMS through VuloMail, webhook delivery and retries |
| Frontend | [FRONTEND-AND-EMBED](FRONTEND-AND-EMBED.md) | Rendering, the block, the shortcode, the script for other sites |
| REST | [REST-API](REST-API.md) | Every route, who may call it, what it returns |
| Extending | [HOOKS](HOOKS.md), [EXTENSIONS](EXTENSIONS.md) | Actions, filters, public functions; modules and admin-app slots used by VuloForm Pro |
| Migration | [MIGRATION](MIGRATION.md) | Importing forms from WPForms, Forminator, Gravity Forms, Contact Form 7, Ninja Forms, Formidable and Fluent Forms |
| Database | [DATABASE](DATABASE.md) | Tables, options, uploads folder, migrations, uninstall |
| Security | [SECURITY-AND-PRIVACY](SECURITY-AND-PRIVACY.md) | Threats considered and how each is handled |
| Admin app | [ADMIN-UI](ADMIN-UI.md) | The React admin app and the builder |
| Quality | [TESTING](TESTING.md) | Unit tests, how to run them, what is not covered |

## Conventions

- Namespace `VuloForm\`, PSR-4 from `classes/`. Global accessor `VuloForm()`.
- Text domain `vuloform`. Hooks are prefixed `vuloform_`. REST namespace `vuloform/v1`.
- PHP 7.4+, WordPress 6.4+.
- Admin capability: `manage_options` (`Utill::CAPABILITY`).
- The public form uses plain JavaScript (`public/js/form.js`); React is only loaded in wp-admin.

## Developer guide

For environment setup, build commands and installing a built plugin on WordPress, see the repository's [DEVELOPER-DOC.md](../../../../DEVELOPER-DOC.md).
