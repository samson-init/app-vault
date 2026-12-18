# DevVault frontend

DevVault's frontend is a React, TypeScript, Vite, and Tailwind CSS application.

## Local server ports

The frontend development server runs at <http://localhost:210>. The production
preview server runs at <http://localhost:4210>. Both ports are fixed; the server
will report an error if its port is already in use instead of silently choosing
a different one. The backend API runs at <http://localhost:3000>.

## Source layout

- `src/main.tsx` starts the React application; `src/App.tsx` mounts the main app.
- `src/pages/` contains screen-level components, grouped by area (`auth`,
  `admin`, `vault`, `workspace`, and others). `pages/app/DevVaultApp.tsx`
  coordinates the authenticated application.
- `src/components/` contains reusable interface elements, including the shared
  shell, settings controls, and loading UI.
- `src/features/` contains domain behavior: hooks, API clients, types, vault
  logic, search, and feature-specific dialogs.
- `src/index.css` contains global theme tokens and base styles.

When adding UI, put route-level screens in `pages/`, reusable presentation
components in `components/`, and domain-specific behavior or UI in the
corresponding `features/` area.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Styling

Tailwind CSS v4 is available through the Vite plugin. New and updated frontend
components should use Tailwind utility classes. The global import intentionally
omits Tailwind Preflight so existing screens can be migrated incrementally
without changing their current browser-reset behavior.
