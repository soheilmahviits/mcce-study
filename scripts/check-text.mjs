// Content lint, run before every build (locally and in CI):
//  1. Persian text must use Persian ی/ک, never Arabic Yeh (U+064A) / Kaf (U+0643): they look the same
//     but break search, sorting and the glossary.
//  2. Lecture material (PDF, slides, documents, archives) must never be committed: the site is public
//     and the files are the lecturers' copyright. Lessons cite file name and slide numbers instead.

import { readdir, readFile } from 'node:fs/promises';
import { extname, join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.astro']);
const TEXT_EXT = new Set(['.md', '.mdx', '.yaml', '.yml', '.ts', '.astro', '.css', '.mjs']);
const FORBIDDEN_EXT = new Set(['.pdf', '.ppt', '.pptx', '.doc', '.docx', '.xls', '.xlsx', '.odt', '.odp', '.zip', '.tgz', '.gz', '.7z', '.rar']);
const ARABIC = /[\u064A\u0643]/g;

async function* walk(dir) {
	for (const entry of await readdir(dir, { withFileTypes: true })) {
		if (entry.isDirectory()) {
			if (!SKIP_DIRS.has(entry.name)) yield* walk(join(dir, entry.name));
		} else yield join(dir, entry.name);
	}
}

// 3. Slide-by-slide pages (*-folien.mdx) must have one "### اسلاید N" entry for every page 1..last,
//    in order, so the student can follow the PDF without gaps.
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const toLatin = (s) => s.replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)));

function checkSlideSequence(rel, content) {
	const numbers = [...content.matchAll(/^###\s+اسلاید\s+([۰-۹0-9]+)/gm)].map((m) => Number(toLatin(m[1])));
	if (numbers.length === 0) return [`${rel}: no "### اسلاید N" entries found`];
	const out = [];
	numbers.forEach((n, i) => {
		if (n !== i + 1) out.push(`${rel}: slide entry #${i + 1} is numbered ${n} (missing, duplicate or out of order)`);
	});
	return out.slice(0, 5);
}

const problems = [];
for await (const file of walk(ROOT)) {
	const rel = relative(ROOT, file).replaceAll('\\', '/');
	const ext = extname(file).toLowerCase();
	if (FORBIDDEN_EXT.has(ext)) {
		problems.push(`${rel}: lecture material / binary documents must not be in the repository`);
		continue;
	}
	if (!TEXT_EXT.has(ext)) continue;
	const content = await readFile(file, 'utf8');
	if (rel.endsWith('-folien.mdx')) problems.push(...checkSlideSequence(rel, content));
	const lines = content.split('\n');
	lines.forEach((line, i) => {
		for (const m of line.matchAll(ARABIC)) {
			const fix = m[0] === '\u064A' ? 'ی' : 'ک';
			problems.push(`${rel}:${i + 1}:${m.index + 1}: Arabic U+${m[0].codePointAt(0).toString(16).toUpperCase()} – use Persian ${fix}`);
		}
	});
}

if (problems.length) {
	console.error(`check-text: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`);
	process.exit(1);
}
console.log('check-text: ok');
