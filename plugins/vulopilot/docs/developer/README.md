# VuloPilot Developer Docs

Code-level documentation for developers who extend or maintain VuloPilot, the free "AI Operating System" plugin for WordPress - site monitoring, SEO/GEO scanning, security checks and automation.

Looking for how to *use* the plugin instead of extend it? See the [user guides](../user/README.md).

## Contents

| Area | Document | Covers |
|---|---|---|
| Architecture | [ARCHITECTURE](ARCHITECTURE.md) | **Start here.** Bootstrap, container, modules, hooks, REST, React. |
| SEO | [SEO-CORE](SEO-CORE.md) | Sitemaps, title formats, IndexNow, robots.txt, redirects, 404 log, post editor sidebar, blocks |
| SEO scanners | [SEO-MODULE](SEO-MODULE.md) | Technical SEO scanners and rules |
| AI visibility | [GEO-MODULE](GEO-MODULE.md), [AI-VISIBILITY-MODULE](AI-VISIBILITY-MODULE.md), [AI-CRAWLER-ANALYTICS-MODULE](AI-CRAWLER-ANALYTICS-MODULE.md) | GEO/AEO scoring, crawler tracking, llms.txt |
| Brand and entities | [BRAND-INTELLIGENCE-MODULE](BRAND-INTELLIGENCE-MODULE.md), [KNOWLEDGE-GRAPH-MODULE](KNOWLEDGE-GRAPH-MODULE.md) | Trust/authority, entity extraction |
| Content | [CONTENT-INTELLIGENCE-MODULE](CONTENT-INTELLIGENCE-MODULE.md) | Content analysis, readability |
| AI | [AI-ARCHITECTURE](AI-ARCHITECTURE.md), [AI-ACTIONS](AI-ACTIONS.md) | Requests, propose/approve/apply, actions |
| Performance | [PERFORMANCE-CORE](PERFORMANCE-CORE.md) | PageSpeed, Web Vitals, asset scanners |
| Site health | [SITE-HEALTH-AND-BACKUPS-CORE](SITE-HEALTH-AND-BACKUPS-CORE.md) | Health scanners, backups |
| Accessibility | [ACCESSIBILITY-MODULE](ACCESSIBILITY-MODULE.md) | WCAG scanners |
| Security | [SECURITY-CORE](SECURITY-CORE.md) | Guards and scanners |
| Automation, findings | [AUTOMATIONS-AND-REPORTS-CORE](AUTOMATIONS-AND-REPORTS-CORE.md), [SCANNERS](SCANNERS.md), [RULE-ENGINE](RULE-ENGINE.md) | Scan pipeline, rules, schedules |
| Settings | [SETTINGS-SYSTEM](SETTINGS-SYSTEM.md) | Storage, screens, integrations, notifications |
| Dashboard | [DASHBOARD-WIDGETS](DASHBOARD-WIDGETS.md) | Widget registry |
| REST | [REST-API](REST-API.md) | Every route, generated from the controllers |
| Database | [DATABASE](DATABASE.md) | Tables and columns |
| Extending | [EXTENSION-SDK](EXTENSION-SDK.md) | Extension classes and filters |

## Conventions

- Namespace `VuloPilot\`, PSR-4 from `classes/`. Global accessor `VuloPilot()`.
- Text domain `vulopilot`. Hooks are prefixed `vulopilot_`. REST namespace `vulopilot/v1`.
- PHP 8.1+, WordPress 6.7+.
- Modules live in `modules/`; discovery and the active-modules option are owned by `classes/Modules.php`.

## Notes

Tables titled "Class reference", "Settings keys" and "REST-API" are generated from the source by a small script that reads class docblocks, `add_action`/`add_filter` calls, `register_rest_route()` and `Utill::VULOPILOT_SETTINGS_DEFAULTS`. If a description looks stale, fix the class docblock and regenerate.

## Developer guide

For environment setup, build commands and installing a built plugin on WordPress, see the repository's [DEVELOPER-DOC.md](../../../../DEVELOPER-DOC.md).
