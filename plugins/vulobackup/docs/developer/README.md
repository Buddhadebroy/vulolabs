# VuloBackup Developer Docs

Code-level documentation for developers who extend or maintain VuloBackup, the free backup/restore/migration plugin for WordPress.

Looking for how to *use* the plugin instead of extend it? See the [user guides](../user/README.md).

## Contents

| Area | Document | Covers |
|---|---|---|
| Architecture | [ARCHITECTURE](ARCHITECTURE.md) | **Start here.** Bootstrap, container, jobs and slices, hooks, REST, React. |
| Backup | [BACKUP-ENGINE](BACKUP-ENGINE.md) | Job runner, the steps, database export, file inventory, archiving, verification, schedule, retention |
| Restore | [RESTORE-AND-MIGRATION](RESTORE-AND-MIGRATION.md) | The steps, staged files, load-then-swap database, address replacement, rollback |
| Format | [BACKUP-FORMAT](BACKUP-FORMAT.md) | `manifest.json`, the dump dialect, zip layout, encrypted files, the download bundle |
| Storage | [STORAGE](STORAGE.md) | The backup folder, destinations, the provider interface, S3 and SFTP, adding a provider |
| Security | [SECURITY-AND-PRIVACY](SECURITY-AND-PRIVACY.md) | Threat model, every protection, remaining risks |
| Data | [DATABASE](DATABASE.md) | No tables: the options, and the files that hold job state |
| Settings | [SETTINGS-SYSTEM](SETTINGS-SYSTEM.md) | The settings option, validation, the auto-saving panels |
| Admin app | [ADMIN-UI](ADMIN-UI.md) | React structure, routing, screens, the job context, zyra usage |
| Logging | [LOGGING](LOGGING.md) | Activity log, job logs, redaction, failure email |
| Diagnostics | [DIAGNOSTICS](DIAGNOSTICS.md) | The checks and how to add one |
| REST | [REST-API](REST-API.md) | Every route |
| Extending | [HOOKS](HOOKS.md), [EXTENDING](EXTENDING.md) | Actions, filters, constants; adding a provider; what an add-on can build on |
| Quality | [TESTING](TESTING.md) | Unit tests, integration tests, linters, release |
| Plans | [ROADMAP](ROADMAP.md) | Deferred features and why |

## Conventions

- Namespace `VuloBackup\`, PSR-4 from `classes/`. Global accessor `VuloBackup()`.
- Text domain `vulobackup`. Hooks are prefixed `vulobackup_`. REST namespace `vulobackup/v1`.
- PHP 7.4 syntax. No union types, constructor promotion, `match` or named arguments.
- No custom database tables. Job state lives in files beside the backups ([DATABASE](DATABASE.md)).
- Nothing may assume one long request. Every step keeps a cursor and can stop after any unit of work ([ARCHITECTURE](ARCHITECTURE.md#3-jobs-and-slices)).
- Nothing read from a backup is trusted ([SECURITY-AND-PRIVACY](SECURITY-AND-PRIVACY.md)).
- Anything not listed in [HOOKS](HOOKS.md) or [EXTENDING](EXTENDING.md) is internal and may change.

## Developer guide

For environment setup, build commands and installing a built plugin on WordPress, see the repository's [DEVELOPER-DOC.md](../../../../DEVELOPER-DOC.md).
