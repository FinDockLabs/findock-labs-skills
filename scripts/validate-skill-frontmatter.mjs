#!/usr/bin/env node
// Validates SKILL.md YAML frontmatter against Anthropic's published Agent Skills
// constraints (https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices),
// which the official `claude plugin validate` CLI does not check:
//   - name: non-empty, <=64 chars, lowercase/numbers/hyphens only, no XML tags,
//     no reserved words ("claude"/"anthropic"), matches its own directory name
//   - description: non-empty, <=1024 chars, no XML tags
//
// Run: node scripts/validate-skill-frontmatter.mjs

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PLUGINS_DIR = path.join(ROOT, 'plugins');

const NAME_MAX = 64;
const DESCRIPTION_MAX = 1024;
const NEAR_LIMIT_RATIO = 0.9;
const RESERVED_WORDS = ['claude', 'anthropic'];

function findSkillDirs() {
  const dirs = [];
  for (const plugin of fs.readdirSync(PLUGINS_DIR, { withFileTypes: true })) {
    if (!plugin.isDirectory()) continue;
    const skillsDir = path.join(PLUGINS_DIR, plugin.name, 'skills');
    if (!fs.existsSync(skillsDir)) continue;
    for (const skill of fs.readdirSync(skillsDir, { withFileTypes: true })) {
      if (!skill.isDirectory() || skill.name === '_shared' || skill.name.startsWith('.')) continue;
      const skillMd = path.join(skillsDir, skill.name, 'SKILL.md');
      if (fs.existsSync(skillMd)) dirs.push({ dir: skill.name, file: skillMd });
    }
  }
  return dirs;
}

// Parses only the two frontmatter shapes actually used in this repo: a plain
// scalar on the same line as the key, or a `>` folded block scalar on subsequent
// indented lines. Not a general YAML parser.
function parseFrontmatter(content) {
  const match = content.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) return null;
  const lines = match[1].split('\n');
  const fields = {};
  let currentKey = null;
  let blockLines = [];

  function flush() {
    if (currentKey && blockLines.length > 0) {
      fields[currentKey] = blockLines
        .map((l) => l.trim())
        .filter((l) => l.length > 0)
        .join(' ');
    }
    blockLines = [];
  }

  for (const line of lines) {
    const topLevelMatch = line.match(/^([\w-]+):\s*(.*)$/);
    if (topLevelMatch) {
      flush();
      currentKey = topLevelMatch[1];
      const rest = topLevelMatch[2].trim();
      if (rest === '' || rest === '>' || rest === '>-' || rest === '|') {
        blockLines = []; // value continues on following indented lines
      } else {
        fields[currentKey] = rest.replace(/^["']|["']$/g, '');
        currentKey = null;
      }
    } else if (currentKey) {
      blockLines.push(line);
    }
  }
  flush();
  return fields;
}

function main() {
  const skills = findSkillDirs();
  const errors = [];

  for (const { dir, file } of skills) {
    const rel = path.relative(ROOT, file);
    const content = fs.readFileSync(file, 'utf8');
    const fm = parseFrontmatter(content);

    if (!fm) {
      errors.push(`${rel}: missing YAML frontmatter block (--- ... ---)`);
      continue;
    }

    const name = fm.name;
    const description = fm.description;

    if (!name) {
      errors.push(`${rel}: missing required "name" field`);
    } else {
      if (name.length > NAME_MAX) {
        errors.push(`${rel}: name is ${name.length} chars, exceeds the ${NAME_MAX} char limit`);
      }
      if (!/^[a-z0-9-]+$/.test(name)) {
        errors.push(`${rel}: name "${name}" must contain only lowercase letters, numbers, and hyphens`);
      }
      if (/[<>]/.test(name)) {
        errors.push(`${rel}: name "${name}" must not contain XML tags`);
      }
      for (const reserved of RESERVED_WORDS) {
        if (name.toLowerCase().includes(reserved)) {
          errors.push(`${rel}: name "${name}" must not contain the reserved word "${reserved}"`);
        }
      }
      if (name !== dir) {
        errors.push(`${rel}: name "${name}" does not match its directory name "${dir}"`);
      }
      console.log(`${rel}: name ${name.length}/${NAME_MAX} chars`);
    }

    if (!description) {
      errors.push(`${rel}: missing required "description" field`);
    } else {
      const nearLimit = description.length >= DESCRIPTION_MAX * NEAR_LIMIT_RATIO;
      if (description.length > DESCRIPTION_MAX) {
        errors.push(`${rel}: description is ${description.length} chars, exceeds the ${DESCRIPTION_MAX} char limit`);
      }
      if (/[<>]/.test(description)) {
        errors.push(`${rel}: description must not contain XML tags`);
      }
      console.log(`${rel}: description ${description.length}/${DESCRIPTION_MAX} chars${nearLimit ? ' (near limit)' : ''}`);
    }
  }

  if (errors.length > 0) {
    console.error('\nSKILL.md frontmatter validation failed:\n');
    for (const e of errors) console.error(`  ✗ ${e}`);
    console.error(`\n${errors.length} issue(s) found across ${skills.length} skill(s).`);
    process.exit(1);
  }

  console.log(`\nSKILL.md frontmatter validation passed — ${skills.length} skill(s) checked.`);
}

main();
