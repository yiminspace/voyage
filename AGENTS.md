# Project Conventions

- Quarry's `slate × dark × classic × normal` appearance is the compatibility baseline.
- Use native `<dialog>` for dialogs and the Popover API for floating surfaces; public component classes use the `vg-*` prefix.
- Verification: run `pnpm typecheck`, `pnpm test`, and `pnpm build` for every publishable change; add `pnpm test:e2e` for CSS, geometry, visual, or browser interaction changes.
- Bump `package.json` version for every change to publishable source or package output.
