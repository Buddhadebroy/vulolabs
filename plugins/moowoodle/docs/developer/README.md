# MooWoodle Developer Docs

Code-level documentation for developers who extend or maintain MooWoodle, the free/base-tier WordPress–Moodle bridge plugin.

Looking for how to *use* the plugin instead of extend it? See the [user guides](../user/README.md).

## Contents

| Area | Document | Covers |
|---|---|---|
| Architecture | [ARCHITECTURE](ARCHITECTURE.md) | **Start here.** Bootstrap, container, hooks, REST, React. No `modules/` system here — see Conventions below. |
| Moodle connection | [MOODLE-CONNECTION](MOODLE-CONNECTION.md) | `ExternalService.php` — the one place every Moodle web-service call goes through |
| Settings | [SETTINGS-SYSTEM](SETTINGS-SYSTEM.md) | Storage, the declarative settings-config pattern, real settings and synchronization tabs |
| Database | [DATABASE](DATABASE.md) | `mw_enrollment`, `mw_moodle_categories`, `mw_courses` tables, `Installer.php` migrations |
| REST | [REST-API](REST-API.md) | The plugin-level dispatcher (this plugin has no module-level REST, since it has no module system) |

## Conventions

- Text domain `moowoodle`. Hooks are prefixed `moowoodle_`. REST namespace `moowoodle/v1`.
- Global accessor `MooWoodle()`.
- Unlike `multivendorx`/`catalogx`, **moowoodle has no `modules/` directory and no module loader** — all code lives in flat `classes/` and `classes/Core/`. Don't scaffold a `modules/` folder expecting it to be discovered by anything; `moowoodle-pro` is also flat `classes/`, with no PHP-level coupling to this free plugin.
- This plugin doesn't own `zyra`; that belongs in the submodule root.

## Developer guide

For environment setup, build commands and installing a built plugin on WordPress, see the repository's [DEVELOPER-DOC.md](../../../../DEVELOPER-DOC.md).
