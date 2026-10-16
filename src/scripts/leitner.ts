// Leitner scheduling with 5 boxes. Pure functions on local calendar dates (YYYY-MM-DD) so the
// day boundary is the learner's midnight and the module can be unit-tested with `node --test`.
//
// Grades: 1 = wrong / "don't know", 2 = correct but guessed or unsure, 3 = correct and sure.
// They map 1:1 to FSRS Again/Hard/Good, so the review log can later be replayed into FSRS.

export type Grade = 1 | 2 | 3;

export interface Card {
	box: number; // 1..5
	due: string; // YYYY-MM-DD
	last: string; // ISO timestamp of the last scheduling answer
	lapses: number;
}

/** Days until the next review per box; box 1 = 1 day … box 5 = 30 days. */
export const INTERVALS = [1, 3, 7, 14, 30] as const;
export const MAX_BOX = INTERVALS.length;

export function addDays(day: string, n: number): string {
	const [y, m, d] = day.split('-').map(Number);
	const date = new Date(Date.UTC(y, m - 1, d + n));
	return date.toISOString().slice(0, 10);
}

export function localDay(now: Date = new Date()): string {
	const y = now.getFullYear();
	const m = String(now.getMonth() + 1).padStart(2, '0');
	const d = String(now.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

/**
 * Next state of a card after one graded answer.
 * - wrong: back to box 1, due tomorrow, lapse counted
 * - guessed/unsure: stays in its box (a 50 % guess must not promote), due after that box's interval
 * - sure: one box up
 * `examDate` caps the due date at the day before the exam, so every item is seen once more before it.
 */
export function next(
	card: Card | undefined,
	grade: Grade,
	today: string,
	nowIso: string,
	examDate: string | null = null,
): Card {
	const box = card?.box ?? 1;
	const lapses = card?.lapses ?? 0;
	let newBox: number;
	if (grade === 1) newBox = 1;
	else if (grade === 2) newBox = box;
	else newBox = Math.min(MAX_BOX, box + 1);

	let due = addDays(today, INTERVALS[newBox - 1]);
	if (examDate) {
		const cap = addDays(examDate, -1);
		if (cap > today && due > cap) due = cap;
	}
	return { box: newBox, due, last: nowIso, lapses: grade === 1 ? lapses + 1 : lapses };
}

export const isDue = (card: Card, today: string) => card.due <= today;

/** Share of keys whose card has reached box 3 or higher (seen correctly and surely at least twice). */
export function mastery(cards: Record<string, Card>, keys: string[]): number {
	if (keys.length === 0) return 0;
	const solid = keys.filter((k) => (cards[k]?.box ?? 0) >= 3).length;
	return solid / keys.length;
}
