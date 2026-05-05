# Solto ERP Agent Notes

## Import Rules

- In `apps/web`, use the `@/*` module alias for imports that resolve under `apps/web/src`.
- Do not import app source through `./src/*`, `../src/*`, or long relative paths.
- Keep relative imports only inside package internals that do not expose an app alias, such as `packages/ui/src`.
- Before adding imports, scan nearby files and match the existing module-boundary style.
