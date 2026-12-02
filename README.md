# VuloLabs (free plugins)

## Architecture

Five independent WordPress plugins live in this repo, sharing only build tooling and the `@multivendorx/zyra` UI kit (an external npm package, not vendored here) - they don't reference each other's code.

- `vulopilot` and `vulocart` each have their own REST namespace (`vulopilot/v1`, `vulocart/v1`), their own module loader (`classes/Modules.php`, folder-scan/reflection based - a folder under `modules/` is discovered only if it has a top-level `Module.php`), and their own `*_loaded` action fired once bootstrap finishes.
- `vulomail`, `vuloform`, `vulobackup` are standalone utility plugins, each with its own REST namespace and bootstrap.

## Plugins in this repo

| Plugin | What it is |
|---|---|
| `vulopilot` | "AI Operating System" plugin - SEO/scan/automation, not WooCommerce-bound |
| `vulocart` | Commerce engine - Cart/Order modules, WooCommerce-adjacent |
| `vulomail` | Standalone email/SMS sending plugin |
| `vuloform` | Standalone form builder |
| `vulobackup` | Standalone backup/restore plugin |

## Folder structure

```
vulolabs/
├── plugins/
│   ├── vulopilot/
│   ├── vulocart/
│   ├── vulomail/
│   ├── vuloform/
│   └── vulobackup/
├── tools/             shared webpack config + release/build scripts
├── DEVELOPER-DOC.md    one-time env setup + new-plugin bootstrap recipe
└── README.md
```
