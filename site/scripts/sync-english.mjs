import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

const siteDir = path.resolve(import.meta.dirname, '..');
const repoRoot = path.resolve(siteDir, '..');
const zhDir = path.join(siteDir, 'src/content/docs/modules');
const enDir = path.join(siteDir, 'src/content/docs/en/modules');

function frontmatter(file) {
	const text = fs.readFileSync(file, 'utf8');
	const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
	if (!match) throw new Error(`${file} 缺少 frontmatter`);
	return parse(match[1]);
}

function readmeBody(text) {
	const lines = text.split('\n');
	const title = lines.find((line) => line.startsWith('# '))?.slice(2).trim();
	if (!title) throw new Error('README 缺少一级标题');
	const start = lines.findIndex((line) => line.startsWith('## '));
	const previous = lines.findIndex((line) => line.startsWith('Previous:'));
	const body = lines.slice(start, previous === -1 ? undefined : previous);
	while (body.length > 0 && body.at(-1).trim() === '') body.pop();
	return { title, body: `${body.join('\n')}\n` };
}

function pagesIn(dir) {
	const found = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) found.push(...pagesIn(full));
		else if (entry.name.endsWith('.md') || entry.name.endsWith('.mdx')) found.push(full);
	}
	return found;
}

fs.mkdirSync(enDir, { recursive: true });

for (const file of pagesIn(zhDir)) {
	const zh = frontmatter(file);
	if (!zh.crate) continue;
	const readmePath = path.join(repoRoot, zh.crate, 'README.md');
	const { title, body } = readmeBody(fs.readFileSync(readmePath, 'utf8'));
	const rel = path.relative(zhDir, file).replace(/\.mdx$/, '.md');
	const out = path.join(enDir, rel);
	fs.mkdirSync(path.dirname(out), { recursive: true });
	const order = zh.sidebar?.order;
	const sidebar = Number.isInteger(order) ? `sidebar:\n  order: ${order}\n` : '';
	const page = `---\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(title)}\n${sidebar}---\n\n${body}`;
	fs.writeFileSync(out, page);
	console.log(`英文页 ${path.relative(siteDir, out)} ← ${zh.crate}/README.md`);
}
