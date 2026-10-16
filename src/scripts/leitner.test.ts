import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, mastery, next } from './leitner.ts';

const NOW = '2026-10-16T20:00:00.000Z';

test('addDays crosses month and year boundaries', () => {
	assert.equal(addDays('2026-10-31', 1), '2026-11-01');
	assert.equal(addDays('2026-12-31', 1), '2027-01-01');
	assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});

test('new card answered surely moves to box 2, due in 3 days', () => {
	const c = next(undefined, 3, '2026-10-16', NOW);
	assert.deepEqual(c, { box: 2, due: '2026-10-19', last: NOW, lapses: 0 });
});

test('wrong answer resets to box 1 and counts a lapse', () => {
	const c = next({ box: 4, due: '2026-10-16', last: NOW, lapses: 1 }, 1, '2026-10-16', NOW);
	assert.equal(c.box, 1);
	assert.equal(c.due, '2026-10-17');
	assert.equal(c.lapses, 2);
});

test('guessed answer keeps the box and does not promote', () => {
	const c = next({ box: 3, due: '2026-10-16', last: NOW, lapses: 0 }, 2, '2026-10-16', NOW);
	assert.equal(c.box, 3);
	assert.equal(c.due, '2026-10-23');
});

test('box never exceeds 5', () => {
	const c = next({ box: 5, due: '2026-10-16', last: NOW, lapses: 0 }, 3, '2026-10-16', NOW);
	assert.equal(c.box, 5);
	assert.equal(c.due, '2026-11-15');
});

test('due date is capped at the day before the exam', () => {
	const c = next({ box: 4, due: '2026-10-16', last: NOW, lapses: 0 }, 3, '2026-10-16', NOW, '2026-10-25');
	assert.equal(c.due, '2026-10-24');
});

test('cap is ignored when the exam is tomorrow or past', () => {
	const c = next(undefined, 3, '2026-10-16', NOW, '2026-10-17');
	assert.equal(c.due, '2026-10-19');
});

test('mastery counts box >= 3', () => {
	const cards = {
		a: { box: 3, due: '', last: '', lapses: 0 },
		b: { box: 1, due: '', last: '', lapses: 0 },
	};
	assert.equal(mastery(cards, ['a', 'b', 'c', 'd']), 0.25);
	assert.equal(mastery(cards, []), 0);
});
