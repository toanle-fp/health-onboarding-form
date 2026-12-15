# Repo rules

## Code review before every commit

Before committing, check the staged files. If any staged file contains UI/UX logic, run
`/superpowers:requesting-code-review` on the change before running `git commit`.

- **Needs review:** components, pages, hooks, form state and step flow, validation schemas, styles, user-facing copy in
  code, and the tests for any of these.
- **No review needed:** config-only commits, such as `package.json`, lockfiles, `tsconfig*.json`, Vite/ESLint/Prettier/
  Vitest config, `.gitignore`, `.editorconfig`, CI files, and docs-only changes (`README.md`, `CLAUDE.md`).
- **Mixed commits:** if a commit has both config files and UI/UX files, the whole change is reviewed.

Fix every Critical and Important finding before committing. If a finding should not be fixed, tell the user why and
let them decide before you commit.
