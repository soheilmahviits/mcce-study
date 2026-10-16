import { defineCollection } from 'astro:content';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { COURSE_IDS } from './data/courses';

const slug = z.string().regex(/^[a-z0-9-]+$/, 'only a-z, 0-9 and "-" allowed');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'expected YYYY-MM-DD');
const slide = z.number().int().positive();

// Arabic Yeh (U+064A) and Kaf (U+0643) look like Persian ی/ک but break search and sorting.
const ARABIC_LETTERS = /[\u064A\u0643]/;
const text = (min = 1) =>
	z
		.string()
		.min(min)
		.refine((s) => !ARABIC_LETTERS.test(s), {
			message: 'contains Arabic Yeh/Kaf (U+064A/U+0643) – use Persian ی (U+06CC) / ک (U+06A9)',
		});

const term = z.strictObject({
	id: slug,
	de: text(),
	en: text(),
	fa: text(),
	note_fa: text().optional(),
	slide: slide.optional(),
});

const tf = z.strictObject({
	id: slug,
	type: z.literal('tf'),
	q: text(5),
	answer: z.boolean(),
	correction: text(5).optional(),
	explain_fa: text(10),
	why_tempting_fa: text(5).optional(),
	group: slug.optional(),
	slide: slide.optional(),
});

const recall = z.strictObject({
	id: slug,
	type: z.literal('recall'),
	q: text(5),
	model: text(10),
	checklist: z.array(text()).min(1).max(6),
	explain_fa: text(10),
	group: slug.optional(),
	slide: slide.optional(),
});

const lesson = z
	.strictObject({
		lesson: slug,
		course: z.enum(COURSE_IDS),
		title: text(),
		source: text(),
		examLang: z.enum(['de', 'en']),
		terms: z.array(term).min(1),
		questions: z.array(z.discriminatedUnion('type', [tf, recall])).min(1),
	})
	.superRefine((l, ctx) => {
		const seen = new Set<string>();
		l.questions.forEach((q, i) => {
			if (seen.has(q.id)) {
				ctx.addIssue({ code: 'custom', path: ['questions', i, 'id'], message: `duplicate question id "${q.id}"` });
			}
			seen.add(q.id);
			// A bracketed negation like "(nicht Typ 2)" only ever appears in false statements and gives the answer away.
			if (q.type === 'tf' && /\(\s*(?:und\s+)?(?:nicht|kein|keine|not|no)\b/i.test(q.q)) {
				ctx.addIssue({
					code: 'custom',
					path: ['questions', i, 'q'],
					message: 'bracketed negation "(nicht …)" is a surface cue for "false" – write a plain statement',
				});
			}
			if (q.type === 'tf' && !q.answer) {
				if (!q.correction) {
					ctx.addIssue({ code: 'custom', path: ['questions', i, 'correction'], message: 'false statements need the corrected true statement' });
				}
				if (!q.why_tempting_fa) {
					ctx.addIssue({ code: 'custom', path: ['questions', i, 'why_tempting_fa'], message: 'false statements need why_tempting_fa' });
				}
			}
		});
		const termIds = new Set<string>();
		l.terms.forEach((t, i) => {
			if (termIds.has(t.id)) {
				ctx.addIssue({ code: 'custom', path: ['terms', i, 'id'], message: `duplicate term id "${t.id}"` });
			}
			termIds.add(t.id);
		});
	});

const deadline = z.strictObject({
	id: slug,
	course: z.enum(COURSE_IDS),
	date: isoDate.optional(),
	time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
	kind: z.enum(['abgabe', 'pruefung', 'praesenz', 'gruppe', 'info']),
	title: text(),
	weight: text().optional(),
	note_fa: text().optional(),
	confirm: z.boolean().optional(),
});

export const collections = {
	docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
	lessons: defineCollection({
		loader: glob({ pattern: '**/*.yaml', base: './src/data/lessons' }),
		schema: lesson,
	}),
	deadlines: defineCollection({
		loader: file('src/data/semester.yaml'),
		schema: deadline,
	}),
};
