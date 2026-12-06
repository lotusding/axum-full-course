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

fs.mkdirSync(enDir, { recursive: true });
const pages = fs.readdirSync(zhDir).filter((name) => name.endsWith('.md') || name.endsWith('.mdx'));

for (const name of pages) {
	const zh = frontmatter(path.join(zhDir, name));
	if (!zh.crate) throw new Error(`${name} 缺少 crate`);
	const readmePath = path.join(repoRoot, zh.crate, 'README.md');
	const { title, body } = readmeBody(fs.readFileSync(readmePath, 'utf8'));
	const out = path.join(enDir, name.replace(/\.mdx$/, '.md'));
	const page = `---\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(title)}\n---\n\n${body}`;
	fs.writeFileSync(out, page);
	console.log(`英文页 ${path.relative(siteDir, out)} ← ${zh.crate}/README.md`);
}
