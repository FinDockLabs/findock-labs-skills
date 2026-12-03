#!/usr/bin/env node
// Walks every .md file in the repo, extracts relative markdown links AND backtick-quoted
// relative .md paths (this repo's cross-references, e.g. `../_shared/jira-fields.md`, are
// written as inline code, not [text](path) links), and fails if any resolve to a path that
// doesn't exist on disk. Covers cross-references between skill files as well as plugin/skill
// READMEs — a general "does this link resolve" check, not specific to any one file.
//
// Run: node scripts/check-links.mjs

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const IGNORED_DIRS = new Set(['.git', 'node_modules']);
const LINK_RE = /\[[^\]]*\]\(([^)]+)\)/g;
// Backtick-quoted paths: require an explicit leading "./" or "../" and a ".md" ending.
// Bare mentions like `references/notion-push.md` are ambiguous in this repo's actual
// prose — they're often citing a DIFFERENT skill's reference file by name (e.g. "see
// spike-writer's own references/notion-push.md"), not a path relative to the current
// file, so they're deliberately excluded to avoid false positives. Only an explicit
// dot-relative prefix unambiguously means "resolve this from here."
const BACKTICK_PATH_RE = /`(\.\.?\/[^`*<>[\]\s]*\.md)`/g;
// Any URI scheme (https:, mailto:, slackChannel:, ...) is external, as is an anchor-only link.
const EXTERNAL_RE = /^([a-z][a-z0-9+.-]*:|#)/i;

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.isFile() && entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function checkTarget(rawTarget, fileDir, file, errors, state) {
  let target = rawTarget.trim();
  if (EXTERNAL_RE.test(target)) return;

  // Strip a trailing anchor fragment (e.g. "file.md#section") before resolving.
  const hashIndex = target.indexOf('#');
  if (hashIndex !== -1) target = target.slice(0, hashIndex);
  if (target === '') return; // was anchor-only

  // Prose sometimes shows link syntax as a template, e.g. "[Article Title](Notion URL)".
  // Every real relative link target in this repo contains a "/" or "." (a path or a
  // filename with an extension); placeholders like "link" or "Notion URL" have neither
  // and often contain a space, so skip those rather than false-positive on them.
  if (/\s/.test(target) || !/[/.]/.test(target)) return;

  state.linksChecked++;
  const resolved = path.resolve(fileDir, target);
  if (!fs.existsSync(resolved)) {
    errors.push(
      `${path.relative(ROOT, file)}: broken link to "${rawTarget}" (resolved: ${path.relative(ROOT, resolved)})`
    );
  }
}

function main() {
  const mdFiles = walk(ROOT);
  const errors = [];
  const state = { linksChecked: 0 };

  for (const file of mdFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const fileDir = path.dirname(file);

    for (const match of content.matchAll(LINK_RE)) {
      checkTarget(match[1], fileDir, file, errors, state);
    }
    for (const match of content.matchAll(BACKTICK_PATH_RE)) {
      checkTarget(match[1], fileDir, file, errors, state);
    }
  }

  if (errors.length > 0) {
    console.error('Relative link check failed:\n');
    for (const e of errors) console.error(`  ✗ ${e}`);
    console.error(`\n${errors.length} broken link(s) found across ${mdFiles.length} file(s).`);
    process.exit(1);
  }

  console.log(`Relative link check passed — ${state.linksChecked} relative link(s) across ${mdFiles.length} file(s), all resolve.`);
}

main();
