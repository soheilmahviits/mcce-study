// Interaction for one quiz item (.qi): true/false, recall with idea-unit checklist, or term card.
// The item reports a grade once per attempt; callers decide whether that attempt is recorded.

import type { Grade } from './leitner';

export type GradeHandler = (el: HTMLElement, grade: Grade) => void;

const VERDICT: Record<Grade, string> = {
	1: '✘ نادرست — این مورد فردا دوباره می‌آید.',
	2: '≈ درست، ولی با حدس یا تردید — همین جعبه می‌ماند.',
	3: '✔ درست و مطمئن.',
};

function finish(el: HTMLElement, grade: Grade, extra = '') {
	el.dataset.state = grade === 1 ? 'wrong' : 'right';
	el.dataset.grade = String(grade);
	const verdict = el.querySelector<HTMLElement>('[data-verdict]');
	if (verdict) verdict.textContent = VERDICT[grade] + (extra ? ` ${extra}` : '');
	el.querySelector<HTMLElement>('.qi-feedback')!.hidden = false;
	el.querySelectorAll<HTMLButtonElement>('.qi-actions button, [data-fix-done], [data-grade-recall]').forEach((b) => {
		if (!b.closest('.qi-feedback .qi-actions')) b.disabled = true;
	});
}

function wireTf(el: HTMLElement, onGrade: GradeHandler) {
	const answer = el.dataset.answer === 'true';
	const fix = el.querySelector<HTMLElement>('.qi-fix')!;
	const guess = el.querySelector<HTMLInputElement>('[data-guess]')!;

	const evaluate = (choice: string) => {
		const correct = choice === String(answer);
		const grade: Grade = !correct ? 1 : guess.checked ? 2 : 3;
		const sureButWrong = !correct && choice !== 'dk' && !guess.checked;
		fix.hidden = true;
		finish(el, grade, sureButWrong ? 'با اطمینان اشتباه کردی؛ همین‌ها بهترین فرصت یادگیری‌اند.' : '');
		onGrade(el, grade);
	};

	el.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((btn) =>
		btn.addEventListener('click', () => {
			if (el.dataset.state) return;
			const choice = btn.dataset.choice!;
			if (choice === 'false') {
				// Writing the corrected statement first deepens the retrieval; it is optional.
				el.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((b) => (b.disabled = true));
				fix.hidden = false;
				fix.querySelector('input')?.focus();
				return;
			}
			evaluate(choice);
		}),
	);
	fix.querySelector('[data-fix-done]')!.addEventListener('click', () => evaluate('false'));
	fix.querySelector('input')!.addEventListener('keydown', (e) => {
		if (e.key === 'Enter') evaluate('false');
	});
}

function wireRecall(el: HTMLElement, onGrade: GradeHandler) {
	el.querySelector('[data-reveal]')!.addEventListener('click', (e) => {
		(e.currentTarget as HTMLButtonElement).disabled = true;
		el.querySelector<HTMLElement>('.qi-feedback')!.hidden = false;
	});
	el.querySelector('[data-grade-recall]')!.addEventListener('click', (e) => {
		if (el.dataset.state) return;
		const boxes = [...el.querySelectorAll<HTMLInputElement>('.qi-check input')];
		const hit = boxes.filter((b) => b.checked).length;
		const grade: Grade = hit === boxes.length ? 3 : hit * 2 >= boxes.length ? 2 : 1;
		(e.currentTarget as HTMLButtonElement).disabled = true;
		boxes.forEach((b) => (b.disabled = true));
		finish(el, grade, `(${hit.toLocaleString('fa-IR')} از ${boxes.length.toLocaleString('fa-IR')} نکته)`);
		onGrade(el, grade);
	});
}

function wireCard(el: HTMLElement, onGrade: GradeHandler) {
	el.querySelector('[data-reveal]')!.addEventListener('click', (e) => {
		(e.currentTarget as HTMLButtonElement).disabled = true;
		el.querySelector<HTMLElement>('.qi-feedback')!.hidden = false;
	});
	el.querySelectorAll<HTMLButtonElement>('[data-grade]').forEach((btn) =>
		btn.addEventListener('click', () => {
			if (el.dataset.state) return;
			const grade = Number(btn.dataset.grade) as Grade;
			el.querySelectorAll<HTMLButtonElement>('[data-grade]').forEach((b) => (b.disabled = true));
			finish(el, grade);
			onGrade(el, grade);
		}),
	);
}

export function wireItem(el: HTMLElement, onGrade: GradeHandler) {
	if (el.dataset.wired) return;
	el.dataset.wired = '1';
	if (el.dataset.type === 'tf') wireTf(el, onGrade);
	else if (el.dataset.type === 'recall') wireRecall(el, onGrade);
	else wireCard(el, onGrade);
}

/** Clears an answered item so it can be tried again (repeat-until-correct). */
export function resetItem(el: HTMLElement) {
	delete el.dataset.state;
	delete el.dataset.grade;
	el.querySelector<HTMLElement>('.qi-feedback')!.hidden = true;
	const fix = el.querySelector<HTMLElement>('.qi-fix');
	if (fix) {
		fix.hidden = true;
		fix.querySelector('input')!.value = '';
	}
	el.querySelectorAll<HTMLButtonElement>('button').forEach((b) => (b.disabled = false));
	el.querySelectorAll<HTMLInputElement>('input[type=checkbox]').forEach((b) => {
		b.checked = false;
		b.disabled = false;
	});
	const ta = el.querySelector('textarea');
	if (ta) ta.value = '';
}

export const examOf = (el: HTMLElement) => el.dataset.exam || null;
