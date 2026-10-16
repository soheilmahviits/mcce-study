import { getCollection, type CollectionEntry } from 'astro:content';
import { COURSES } from '../data/courses';

export type LessonData = CollectionEntry<'lessons'>['data'];
export type Term = LessonData['terms'][number];
export type Question = LessonData['questions'][number];
export type GlobalTerm = Term & { lesson: string };

interface Registry {
	lessons: Map<string, LessonData>;
	terms: Map<string, GlobalTerm>;
	/** docs page id (e.g. "virt/ilv-02a") per lesson id, used for links back to the lesson */
	pages: Map<string, string>;
}

const REF = /\[\[([a-z0-9-]+)\]\]/g;

let cached: Promise<Registry> | undefined;

/**
 * Loads all lessons once per build and checks cross-file rules the per-entry schema cannot see:
 * file name = lesson id, globally unique term ids, every [[termId]] resolves, every lesson has a page.
 * Any violation throws, which fails `astro build`.
 */
export function registry(): Promise<Registry> {
	cached ??= build();
	return cached;
}

async function build(): Promise<Registry> {
	const [entries, docs] = await Promise.all([getCollection('lessons'), getCollection('docs')]);
	const errors: string[] = [];
	const lessons = new Map<string, LessonData>();
	const terms = new Map<string, GlobalTerm>();

	for (const entry of entries) {
		const l = entry.data;
		if (entry.id !== l.lesson) errors.push(`${entry.id}.yaml: field "lesson" is "${l.lesson}" but must equal the file name`);
		if (lessons.has(l.lesson)) errors.push(`lesson id "${l.lesson}" used twice`);
		lessons.set(l.lesson, l);
		if (l.examLang !== COURSES[l.course].examLang) {
			errors.push(`${l.lesson}: examLang "${l.examLang}" differs from course "${l.course}" (${COURSES[l.course].examLang})`);
		}
		for (const t of l.terms) {
			const prev = terms.get(t.id);
			if (prev) errors.push(`term id "${t.id}" defined in both ${prev.lesson} and ${l.lesson}; reuse it instead of redefining`);
			else terms.set(t.id, { ...t, lesson: l.lesson });
		}
	}

	for (const l of lessons.values()) {
		const strings = l.questions.flatMap((q) =>
			q.type === 'tf'
				? [q.q, q.correction, q.explain_fa, q.why_tempting_fa]
				: [q.q, q.model, q.explain_fa, ...q.checklist],
		);
		for (const s of [...strings, ...l.terms.map((t) => t.note_fa)]) {
			if (!s) continue;
			for (const m of s.matchAll(REF)) {
				if (!terms.has(m[1])) errors.push(`${l.lesson}: unknown term reference [[${m[1]}]]`);
			}
		}
	}

	// Convention: lesson "virt-ilv-02a" lives at docs page "virt/ilv-02a".
	const docIds = new Set(docs.map((d) => d.id));
	const pages = new Map<string, string>();
	for (const l of lessons.values()) {
		const prefix = `${l.course}-`;
		const page = l.lesson.startsWith(prefix) ? `${l.course}/${l.lesson.slice(prefix.length)}` : '';
		if (!page || !docIds.has(page)) {
			errors.push(`${l.lesson}: expected page src/content/docs/${page || `${l.course}/<name>`}.mdx (lesson id must be "<course>-<page name>")`);
		} else pages.set(l.lesson, page);
	}

	if (errors.length) throw new Error(`Lesson data invalid:\n  - ${errors.join('\n  - ')}`);
	return { lessons, terms, pages };
}

export async function getLesson(id: string): Promise<LessonData> {
	const l = (await registry()).lessons.get(id);
	if (!l) throw new Error(`Unknown lesson "${id}" (no src/data/lessons/${id}.yaml)`);
	return l;
}

export async function getTerm(id: string): Promise<GlobalTerm> {
	const t = (await registry()).terms.get(id);
	if (!t) throw new Error(`Unknown term id "${id}" – define it in a lesson YAML under terms:`);
	return t;
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ESCAPES[c]);

/** German/English headword without the plural part: "der Hypervisor, -en" -> "der Hypervisor". */
export const headword = (de: string) => de.split(',')[0].trim();

export function termChipHtml(t: Term, short = false): string {
	const fa = `<span class="term-fa">${escapeHtml(t.fa)}</span>`;
	const de = `<span lang="de" dir="ltr">${escapeHtml(headword(t.de))}</span>`;
	const en = `<span lang="en" dir="ltr">${escapeHtml(t.en)}</span>`;
	const inner = short ? `${fa} (${de})` : `${fa} (${de} · ${en})`;
	return `<span class="term" data-term="${escapeHtml(t.id)}">${inner}</span>`;
}

// A run of Latin-script text (product names, abbreviations, German words) inside Persian prose.
// Brackets stay outside the run so they pair up in the Persian context.
const LATIN_RUN = /[A-Za-zÀ-ÖØ-öø-ÿ0-9][A-Za-zÀ-ÖØ-öø-ÿ0-9 .,:/+\-–'’&?!]*[A-Za-zÀ-ÖØ-öø-ÿ0-9+?!]|[A-Za-zÀ-ÖØ-öø-ÿ]/g;

/**
 * In Persian text every Latin run becomes its own bidi isolate. Without this, neutral characters
 * between two Latin words (e.g. the Persian comma in «ESX، Xen») take LTR direction and the words
 * appear in the wrong order.
 */
function isolateLatin(raw: string): string {
	let out = '';
	let last = 0;
	for (const m of raw.matchAll(LATIN_RUN)) {
		out += escapeHtml(raw.slice(last, m.index));
		out += `<bdi dir="ltr">${escapeHtml(m[0])}</bdi>`;
		last = m.index + m[0].length;
	}
	return out + escapeHtml(raw.slice(last));
}

/**
 * Renders the two inline markers allowed in YAML strings: [[termId]] and `code`.
 * All other text is escaped, so YAML content can never inject markup.
 * `rtl`: the string is Persian prose; Latin runs are isolated (see isolateLatin).
 */
export async function inline(s: string | undefined, opts: { rtl?: boolean } = {}): Promise<string> {
	if (!s) return '';
	const { terms } = await registry();
	const text = opts.rtl ? isolateLatin : escapeHtml;
	let out = '';
	let last = 0;
	for (const m of s.matchAll(/`([^`]+)`|\[\[([a-z0-9-]+)\]\]/g)) {
		out += text(s.slice(last, m.index));
		if (m[1] !== undefined) out += `<code dir="ltr">${escapeHtml(m[1])}</code>`;
		else {
			const t = terms.get(m[2]);
			if (!t) throw new Error(`Unknown term reference [[${m[2]}]]`);
			out += termChipHtml(t, true);
		}
		last = m.index + m[0].length;
	}
	return out + text(s.slice(last));
}

export const itemKey = (lesson: string, id: string) => `${lesson}:${id}`;
