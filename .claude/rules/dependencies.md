---
paths:
  - "**/{package.json,pnpm-workspace.yaml,bunfig.toml,.npmrc,Cargo.toml,pyproject.toml,requirements.txt,go.mod,composer.json,Gemfile}"
---

# Dependency rules

- Before installing, confirm the exact name and repository in the library's official documentation. Being on the registry does **not** prove a package is trustworthy.
- Be suspicious of a package that is brand new, has few downloads, has no repository or is named almost like a famous one.
- Use the latest stable release when adding or updating dependencies, regardless of publication date. Exclude prereleases unless explicitly requested. Check compatibility and keep exact versions in `package.json`.
- Commit the lockfile and, in CI, install exactly what it says (`bun ci`, `cargo build --locked`).
- Allow install scripts only for packages that really need them.
- Run the ecosystem's audit (`bun audit`, `cargo audit`) when changing dependencies, and report what it finds.
