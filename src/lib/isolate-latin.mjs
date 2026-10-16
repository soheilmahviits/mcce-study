// Markdown/MDX hast plugin (Sätteri processor): in Persian (RTL) prose, wrap every run of
// Latin-script text in <bdi dir="ltr">. Neutral characters between two Latin words (Persian comma
// «،», parentheses, digits) otherwise take the wrong direction, so product names or German terms
// appear in the wrong order. Code, explicit LTR/language blocks and our own term and quote
// components are left alone.

const LATIN_RUN = /[A-Za-zÀ-ÖØ-öø-ÿ0-9][A-Za-zÀ-ÖØ-öø-ÿ0-9 .,:/+\-–'’&?!]*[A-Za-zÀ-ÖØ-öø-ÿ0-9+?!]|[A-Za-zÀ-ÖØ-öø-ÿ]/g;
const HAS_LATIN_LETTER = /[A-Za-zÀ-ÖØ-öø-ÿ]/;
// A German "?" or "!" at the end of a run would otherwise jump to the other side in RTL text, also in
// the table of contents, which only sees plain text. A trailing LEFT-TO-RIGHT MARK keeps it in place.
const LRM = String.fromCharCode(0x200e);
const withMark = (run) => (/[?!]$/.test(run) ? run + LRM : run);
const SKIP_TAGS = new Set(['code', 'pre', 'kbd', 'samp', 'bdi', 'bdo', 'script', 'style', 'svg', 'math', 'textarea', 'title']);
const SKIP_COMPONENTS = new Set(['De', 'T', 'Quiz', 'TermTable', 'LessonHeader', 'Code']);

function insideSkipped(node, ctx) {
	for (let p = ctx.parent(node); p; p = ctx.parent(p)) {
		if (p.type === 'element') {
			if (SKIP_TAGS.has(p.tagName)) return true;
			const props = p.properties ?? {};
			if (props.dir || props.lang) return true;
		} else if ((p.type === 'mdxJsxFlowElement' || p.type === 'mdxJsxTextElement') && SKIP_COMPONENTS.has(p.name)) {
			return true;
		}
	}
	return false;
}

/** Splits a string into text and <bdi> nodes; returns null when there is nothing to isolate. */
export function splitLatin(value) {
	const parts = [];
	let last = 0;
	for (const m of value.matchAll(LATIN_RUN)) {
		if (!HAS_LATIN_LETTER.test(m[0])) continue; // a bare number needs no isolation
		if (m.index > last) parts.push({ type: 'text', value: value.slice(last, m.index) });
		parts.push({ type: 'element', tagName: 'bdi', properties: { dir: 'ltr' }, children: [{ type: 'text', value: withMark(m[0]) }] });
		last = m.index + m[0].length;
	}
	if (parts.length === 0) return null;
	if (last < value.length) parts.push({ type: 'text', value: value.slice(last) });
	return parts;
}

export const isolateLatin = {
	name: 'isolate-latin',
	text(node, ctx) {
		if (!HAS_LATIN_LETTER.test(node.value) || insideSkipped(node, ctx)) return;
		const parts = splitLatin(node.value);
		if (parts) ctx.replaceNode(node, parts);
	},
};
