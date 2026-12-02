import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import { describe, expect, it } from 'vitest';

const repoRoot = join(import.meta.dirname, '..');

/**
 * "pnpm is the only package manager" is stated in three places that cannot
 * enforce it: `.npmrc` (`engine-strict=true` constrains Node, not the manager),
 * `packageManager` (pnpm, Vite+ and CI read it; npm, yarn and bun do not have
 * to) and the README. None of them stops `npm install` from being run in a checkout
 * and none of them notices the lockfile it leaves behind.
 *
 * A foreign lockfile is the observable, durable consequence of the mistake —
 * the moment one is committed the repository has two disagreeing dependency
 * graphs and `pnpm install --frozen-lockfile` is no longer the whole truth.
 * `.gitignore` lists `package-lock.json`, which makes the accident quiet rather
 * than impossible: an explicit `git add -f`, a merge from a branch that already
 * carried one, or a `yarn.lock`/`bun.lock` (neither is ignored) all land
 * without a word. This file is the check that speaks up.
 *
 * The alternative — a `preinstall` guard such as `npx only-allow pnpm` — is
 * rejected on its own terms: it would make `npx` a required part of a
 * repository whose stated position is that npm and npx are not used, and
 * `.npmrc` sets `ignore-scripts=true`, so the guard would not run here anyway.
 */

const FOREIGN_LOCKFILES = ['package-lock.json', 'yarn.lock', 'bun.lock', 'bun.lockb'];

function trackedFiles(): string[] {
  const injected = process.env['EDGE_TRACKED_FILES'];
  if (injected !== undefined) {
    return injected.split('\n').filter(Boolean);
  }
  return execFileSync('git', ['ls-files'], { cwd: repoRoot, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);
}

describe('package manager invariants', () => {
  it('tracks pnpm-lock.yaml and no other lockfile', () => {
    const lockfiles = trackedFiles().filter((file) => FOREIGN_LOCKFILES.includes(basename(file)));
    expect(lockfiles).toEqual([]);
    expect(trackedFiles()).toContain('pnpm-lock.yaml');
  });

  // Vite+ (`vp env`) installs Node.js and pnpm (adr/031-use-vite-plus-for-node-and-pnpm.md).
  // package.json is the single source it reads, and CI reads the same fields:
  // `engines.node` for Node.js and `packageManager` for pnpm. There is no
  // mise.toml, and no `devEngines` (with `onFail: download` pnpm would fetch its
  // own copy behind Vite+).
  it('declares Node and pnpm once in package.json for Vite+ and CI', () => {
    const manifest: {
      packageManager?: string;
      engines?: { node?: string };
      devEngines?: unknown;
    } = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8'));

    expect(existsSync(join(repoRoot, 'mise.toml'))).toBe(false);
    expect(manifest.devEngines).toBeUndefined();
    expect(manifest.engines?.node).toMatch(/^\d+\.\d+\.\d+$/u);
    expect(manifest.packageManager).toMatch(/^pnpm@\d+\.\d+\.\d+$/u);
  });

  // pnpm 12 parses pnpm-workspace.yaml with a Rust YAML parser that refuses a
  // run of more than 32 comment lines waiting on an entry inside a collection:
  // "too many consecutive comments before resolving collection entry". The file
  // is heavily commented by design, so the limit is easy to cross by adding one
  // more paragraph — and the failure is a hard config-load error on every pnpm
  // command, not a warning. Comments before a top-level key are not capped, so
  // block-level rationale belongs at column 1 above the key it explains.
  it('keeps indented comment runs in pnpm-workspace.yaml under pnpm 12 limit', () => {
    const lines = readFileSync(join(repoRoot, 'pnpm-workspace.yaml'), 'utf8').split('\n');
    let run = 0;
    let longest = 0;
    for (const line of lines) {
      if (/^\s+#/u.test(line)) {
        run += 1;
        longest = Math.max(longest, run);
      } else if (line.trim() !== '') {
        run = 0;
      }
    }
    expect(longest).toBeLessThanOrEqual(32);
  });
});
