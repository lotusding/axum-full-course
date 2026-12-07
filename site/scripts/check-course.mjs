import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

const siteDir = path.resolve(import.meta.dirname, '..');
const repoRoot = path.resolve(siteDir, '..');
const zhDir = path.join(siteDir, 'src/content/docs/modules');

const headingZh = new Map([
	["What You'll Learn", '你会学到什么'],
	['Prerequisites', '前置条件'],
	['How to Run', '如何运行'],
	['Endpoints', '端点'],
	['Key Concepts', '关键概念'],
	['Working Examples', '可运行的例子'],
	['Try It', '试一试'],
	['Common Mistakes', '常见错误'],
	['Exercises', '练习'],
]);

const errors = [];
function fail(message) {
	errors.push(message);
}

function read(file) {
	return fs.readFileSync(file, 'utf8');
}

function members() {
	const cargo = read(path.join(repoRoot, 'Cargo.toml'));
	const block = cargo.match(/members\s*=\s*\[([\s\S]*?)\]/);
	if (!block) return [];
	const found = [];
	for (const line of block[1].split('\n')) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) continue;
		const match = trimmed.match(/^"([^"]+)"/);
		if (match) found.push(match[1]);
	}
	return new Set(found);
}

function bodyOf(text) {
	return text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '');
}

function headings(text) {
	return text
		.split('\n')
		.filter((line) => line.startsWith('## '))
		.map((line) => line.slice(3).trim());
}

function fences(text) {
	return [...text.matchAll(/```[^\n]*\n([\s\S]*?)```/g)].map((match) => match[1].replace(/\s+$/, ''));
}

function exercises(text, heading) {
	const lines = text.split('\n');
	const start = lines.findIndex((line) => line.trim() === `## ${heading}`);
	if (start === -1) return null;
	const items = [];
	for (const line of lines.slice(start + 1)) {
		if (line.startsWith('## ')) break;
		if (/^\d+\.\s+/.test(line)) items.push(line.replace(/^\d+\.\s+/, '').trim());
	}
	return items;
}

function pagesIn(dir) {
	if (!fs.existsSync(dir)) return [];
	const found = [];
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) found.push(...pagesIn(full));
		else if (entry.name.endsWith('.md') || entry.name.endsWith('.mdx')) found.push(full);
	}
	return found;
}

const published = members();
const pages = pagesIn(zhDir);
let checked = 0;

for (const file of pages) {
	const raw = read(file);
	const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
	const data = match ? parse(match[1]) : null;
	const rel = path.relative(zhDir, file);
	const where = `modules/${rel}`;
	const nested = rel.includes(path.sep);
	if (!data?.crate) {
		if (!nested) fail(`${where} 缺少 crate`);
		continue;
	}
	checked += 1;
	if (!published.has(data.crate)) fail(`${where} 的 crate ${data.crate} 不在 Cargo.toml members 里`);
	const readmePath = path.join(repoRoot, data.crate, 'README.md');
	if (!fs.existsSync(readmePath)) {
		fail(`${where} 找不到 ${data.crate}/README.md`);
		continue;
	}

	const readme = read(readmePath);
	const page = bodyOf(raw);
	if (page.includes('译文对照') || /^上一页[:：]/m.test(page) || /^下一页[:：]/m.test(page)) {
		fail(`${where} 含有译文对照或手写的上一页、下一页`);
	}

	const expected = headings(readme).map((heading) => {
		if (!headingZh.has(heading)) fail(`${data.crate}/README.md 有未登记的章节「${heading}」`);
		return headingZh.get(heading);
	});
	const actual = headings(page);
	if (expected.join('\n') !== actual.join('\n')) {
		fail(`${where} 的二级标题与 README 不一致\n  期望: ${expected.filter(Boolean).join(' / ')}\n  实际: ${actual.join(' / ')}`);
	}

	const readmeExercises = exercises(readme, 'Exercises');
	const pageExercises = exercises(page, '练习');
	if (readmeExercises === null || pageExercises === null) {
		fail(`${where} 或 README 缺少练习一节`);
	} else if (readmeExercises.length !== pageExercises.length) {
		fail(`${where} 有 ${pageExercises.length} 道练习，README 有 ${readmeExercises.length} 道`);
	}

	const readmeCode = fences(readme);
	const pageCode = fences(page);
	if (readmeCode.join('\n---\n') !== pageCode.join('\n---\n')) {
		fail(`${where} 的代码块与 README 不一致`);
	}
}

if (errors.length) {
	console.error(`课程对照失败，共 ${errors.length} 个问题：\n`);
	for (const message of errors) console.error(`- ${message}\n`);
	process.exit(1);
}

console.log(`课程对照通过：${checked} 章译文与对应 README 的章节、练习和代码块一致。`);
