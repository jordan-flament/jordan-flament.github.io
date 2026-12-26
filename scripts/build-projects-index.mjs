import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, basename } from 'node:path';

const PROJECTS_DIR = 'content/projects';
const OUTPUT_FILE = 'content/projects-index.json';

function parseScalar(raw) {
  const val = raw.trim();
  if (val === '' || val === 'null' || val === '~') return '';
  if (val === 'true') return true;
  if (val === 'false') return false;
  if (val === '[]') return [];
  if (/^-?\d+(\.\d+)?$/.test(val)) return Number(val);
  if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
    return val.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
  }
  return val;
}

/**
 * Lightweight zero-dependency YAML frontmatter parser tailored for Pages CMS output.
 * Supports: scalars, string lists, and lists of flat objects (e.g. gallery items).
 */
function parseFrontmatter(content) {
  const match = content.replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) {
    return { data: {}, body: content.trim() };
  }

  const lines = match[1].split('\n');
  const body = match[2].trim();
  const data = {};

  let currentKey = null;
  let currentListItem = null;

  for (const rawLine of lines) {
    if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;

    // Top-level key: value
    const topMatch = rawLine.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (topMatch) {
      currentKey = topMatch[1];
      currentListItem = null;
      const rest = topMatch[2].trim();
      if (rest === '' || rest === '|') {
        data[currentKey] = [];
      } else {
        data[currentKey] = parseScalar(rest);
      }
      continue;
    }

    // List item under currentKey
    const listMatch = rawLine.match(/^\s*-\s+(.*)$/);
    if (listMatch && currentKey) {
      if (!Array.isArray(data[currentKey])) data[currentKey] = [];
      const itemContent = listMatch[1].trim();
      const objFirstProp = itemContent.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
      if (objFirstProp) {
        currentListItem = { [objFirstProp[1]]: parseScalar(objFirstProp[2]) };
        data[currentKey].push(currentListItem);
      } else {
        currentListItem = null;
        data[currentKey].push(parseScalar(itemContent));
      }
      continue;
    }

    // Continuation property inside a list object (supports 2+ space indent)
    const nestedProp = rawLine.match(/^\s{2,}([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (nestedProp && currentListItem) {
      currentListItem[nestedProp[1]] = parseScalar(nestedProp[2]);
    }
  }

  return { data, body };
}

async function main() {
  const entries = await readdir(PROJECTS_DIR);
  const mdFiles = entries.filter((f) => f.endsWith('.md')).sort();
  const projects = [];

  for (const file of mdFiles) {
    const raw = await readFile(join(PROJECTS_DIR, file), 'utf8');
    const { data, body } = parseFrontmatter(raw);
    const slug = basename(file, '.md');
    projects.push({
      slug,
      title: data.title || slug,
      emoji: data.emoji || '⚙️',
      summary: data.summary || '',
      status: data.status || 'Terminé',
      accent: data.accent || 'blue',
      order: typeof data.order === 'number' ? data.order : 999,
      cover: data.cover || '',
      objective: data.objective || '',
      duration: data.duration || '',
      tags: Array.isArray(data.tags) ? data.tags : [],
      timeline: Array.isArray(data.timeline) ? data.timeline : [],
      hardware: Array.isArray(data.hardware) ? data.hardware : [],
      gallery: Array.isArray(data.gallery) ? data.gallery : [],
      body,
    });
  }

  projects.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'fr'));
  await writeFile(OUTPUT_FILE, JSON.stringify(projects, null, 2) + '\n', 'utf8');
  console.log(`Generated ${OUTPUT_FILE} with ${projects.length} project(s).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
