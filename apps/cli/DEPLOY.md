# Deploying @lokeshhh/devblitz-cli

The CLI is a Node.js tool that runs as `devblitz`. You can ship it in three main ways.

---

## 1. Build (for local or CI use)

From the **monorepo root**:

```bash
pnpm install
pnpm --filter @lokeshhh/devblitz-cli build
```

This builds the CLI and its workspace dependencies (`@devblitz-v1/env`, `@lokeshhh/testkit`). Run it with:

```bash
node apps/cli/bin/run
# or
pnpm --filter @lokeshhh/devblitz-cli start
```

---

## 2. Publish to npm (recommended for public install)

Users can then install globally:

```bash
npm install -g @lokeshhh/devblitz-cli
# or
pnpm add -g @lokeshhh/devblitz-cli
```

### Steps

1. **Publish `@lokeshhh/testkit` first** (the CLI uses it when the contest project doesn’t have it):

   ```bash
   cd apps/testkit
   pnpm build
   pnpm publish --access public
   ```

2. **Publish the CLI**  
   In `apps/cli/package.json`, point `@lokeshhh/testkit` to the published version (e.g. `"@lokeshhh/testkit": "^1.0.0"`) instead of `workspace:*` for the publish. You can keep `workspace:*` in the repo and use a small script or `pnpm publish --pack-dir` to replace it when publishing.

3. **Build and publish from repo root**:

   ```bash
   pnpm --filter @lokeshhh/testkit build
   pnpm --filter @lokeshhh/devblitz-cli build
   cd apps/cli
   pnpm publish --access public
   ```

4. **Versioning**  
   Bump `version` in `apps/cli/package.json` (and in `apps/testkit/package.json` when you change testkit) before each publish.

**Note:** The CLI lists `@devblitz-v1/env` but doesn’t import it in code. You can remove that dependency from `apps/cli/package.json` if you want a simpler publish; otherwise publish the `packages/env` package first and depend on it by version.

---

## 3. GitHub Releases (tarball or binary)

For teams that don’t use npm:

1. **Build from root** (as in section 1).
2. **Pack the CLI** (from repo root):

   ```bash
   pnpm --filter @lokeshhh/devblitz-cli build
   cd apps/cli && pnpm pack
   ```

   This creates `lokeshhh-devblitz-cli-1.0.0.tgz`. Upload it to a GitHub Release so users can install with:

   ```bash
   npm install -g ./lokeshhh-devblitz-cli-1.0.0.tgz
   ```

3. **Optional: standalone binary**  
   Use [pkg](https://github.com/vercel/pkg) or [nexe](https://github.com/nexe/nexe) to build a single executable (no Node install required). This usually means bundling the CLI (e.g. with `tsup` or `esbuild`) and then pointing `pkg` at the bundle and Node runtime.

---

## Summary

| Method              | Command / use case |
|---------------------|--------------------|
| Local / CI          | `pnpm --filter @lokeshhh/devblitz-cli build` then `node apps/cli/bin/run` |
| Public install      | Publish `@lokeshhh/testkit`, then `@lokeshhh/devblitz-cli` to npm; users run `npm i -g @lokeshhh/devblitz-cli` |
| Tarball / Releases  | `pnpm pack` in `apps/cli`, attach `.tgz` to a GitHub Release |
