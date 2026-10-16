// Progress store in localStorage under one namespaced key (all <user>.github.io project sites share
// one origin). Failures are never silent: if storage is unavailable the app keeps working in memory
// and shows a banner, and the user is pushed to export a backup.

import { localDay, next, type Card, type Grade } from './leitner';

const KEY = 'mcce-study';
const SCHEMA_VERSION = 1;
const LOG_LIMIT = 20000;

export interface LogEntry {
	id: string;
	ts: string;
	grade: Grade;
}

export interface State {
	schemaVersion: number;
	cards: Record<string, Card>;
	log: LogEntry[];
	/** semester plan items ticked as done: id -> ISO timestamp */
	done: Record<string, string>;
	/** keys missed in the last review session, replayed first next time */
	lastMisses: string[];
	lastExport: string | null;
}

const empty = (): State => ({
	schemaVersion: SCHEMA_VERSION,
	cards: {},
	log: [],
	done: {},
	lastMisses: [],
	lastExport: null,
});

let state: State | undefined;
let persistent = true;
const listeners = new Set<() => void>();

function warn(message: string) {
	persistent = false;
	document.querySelectorAll<HTMLElement>('[data-storage-banner]').forEach((el) => {
		el.hidden = false;
		el.textContent = message;
	});
}

function isObject(v: unknown): v is Record<string, unknown> {
	return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Validates the shape of a parsed state; returns a fresh State or throws with a readable reason. */
function normalize(raw: unknown): State {
	if (!isObject(raw)) throw new Error('فایل پشتیبان ساختار درستی ندارد.');
	const version = raw.schemaVersion;
	if (typeof version !== 'number') throw new Error('schemaVersion پیدا نشد.');
	if (version > SCHEMA_VERSION) throw new Error(`نسخه‌ی فایل (${version}) جدیدتر از این سایت است.`);
	const s = empty();
	if (isObject(raw.cards)) {
		for (const [k, c] of Object.entries(raw.cards)) {
			if (isObject(c) && typeof c.box === 'number' && typeof c.due === 'string') {
				s.cards[k] = {
					box: Math.min(5, Math.max(1, Math.round(c.box))),
					due: c.due,
					last: typeof c.last === 'string' ? c.last : '',
					lapses: typeof c.lapses === 'number' ? c.lapses : 0,
				};
			}
		}
	}
	if (Array.isArray(raw.log)) {
		s.log = raw.log.filter(
			(e): e is LogEntry => isObject(e) && typeof e.id === 'string' && typeof e.ts === 'string' && [1, 2, 3].includes(e.grade as number),
		);
	}
	if (isObject(raw.done)) {
		for (const [k, v] of Object.entries(raw.done)) if (typeof v === 'string') s.done[k] = v;
	}
	if (Array.isArray(raw.lastMisses)) s.lastMisses = raw.lastMisses.filter((k): k is string => typeof k === 'string');
	if (typeof raw.lastExport === 'string') s.lastExport = raw.lastExport;
	return s;
}

export function getState(): State {
	if (state) return state;
	try {
		const raw = localStorage.getItem(KEY);
		state = raw ? normalize(JSON.parse(raw)) : empty();
	} catch (err) {
		state = empty();
		warn(
			err instanceof DOMException
				? 'مرورگر اجازه‌ی ذخیره نمی‌دهد (مثلاً حالت خصوصی). پیشرفتت فقط تا بستن صفحه می‌ماند — قبل از بستن «پشتیبان» بگیر.'
				: 'داده‌ی ذخیره‌شده خراب بود و نادیده گرفته شد. اگر پشتیبان داری، آن را وارد کن.',
		);
	}
	return state;
}

function save() {
	const s = getState();
	if (s.log.length > LOG_LIMIT) s.log = s.log.slice(-LOG_LIMIT);
	if (persistent) {
		try {
			localStorage.setItem(KEY, JSON.stringify(s));
		} catch {
			warn('فضای ذخیره‌سازی مرورگر پر است یا در دسترس نیست. همین حالا «پشتیبان» بگیر.');
		}
	}
	listeners.forEach((fn) => fn());
}

export function onChange(fn: () => void) {
	listeners.add(fn);
	window.addEventListener('storage', (e) => {
		if (e.key === KEY) {
			state = undefined;
			fn();
		}
	});
}

export function record(key: string, grade: Grade, examDate: string | null) {
	const s = getState();
	const now = new Date();
	s.cards[key] = next(s.cards[key], grade, localDay(now), now.toISOString(), examDate);
	s.log.push({ id: key, ts: now.toISOString(), grade });
	save();
}

/** Puts keys that are not yet scheduled into box 1, due tomorrow. Returns how many were added. */
export function enqueue(keys: string[]): number {
	const s = getState();
	const today = localDay();
	let added = 0;
	for (const k of keys) {
		if (s.cards[k]) continue;
		const tomorrow = next(undefined, 1, today, '', null).due;
		s.cards[k] = { box: 1, due: tomorrow, last: '', lapses: 0 };
		added++;
	}
	if (added) save();
	return added;
}

export function setDone(id: string, done: boolean) {
	const s = getState();
	if (done) s.done[id] = new Date().toISOString();
	else delete s.done[id];
	save();
}

export function setLastMisses(keys: string[]) {
	getState().lastMisses = keys;
	save();
}

export function exportBackup() {
	const s = getState();
	s.lastExport = new Date().toISOString();
	save();
	const blob = new Blob([JSON.stringify(s, null, 1)], { type: 'application/json' });
	const a = document.createElement('a');
	a.href = URL.createObjectURL(blob);
	a.download = `mcce-study-${localDay()}.json`;
	document.body.append(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Merges a backup: per card the newer `last` wins, logs are unioned, done-marks are unioned. */
export function importBackup(json: string): { cards: number; log: number } {
	const incoming = normalize(JSON.parse(json));
	const s = getState();
	let cards = 0;
	for (const [k, c] of Object.entries(incoming.cards)) {
		const mine = s.cards[k];
		if (!mine || (c.last && c.last > mine.last)) {
			s.cards[k] = c;
			cards++;
		}
	}
	const seen = new Set(s.log.map((e) => `${e.id}|${e.ts}`));
	let log = 0;
	for (const e of incoming.log) {
		if (!seen.has(`${e.id}|${e.ts}`)) {
			s.log.push(e);
			log++;
		}
	}
	s.log.sort((a, b) => a.ts.localeCompare(b.ts));
	Object.assign(s.done, incoming.done);
	save();
	return { cards, log };
}

export function daysSinceExport(): number | null {
	const last = getState().lastExport;
	if (!last) return null;
	return Math.floor((Date.now() - Date.parse(last)) / 86_400_000);
}
