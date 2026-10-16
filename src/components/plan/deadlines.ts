import { getCollection, type CollectionEntry } from 'astro:content';

export type Deadline = CollectionEntry<'deadlines'>['data'];

export const KIND_LABEL: Record<Deadline['kind'], string> = {
	abgabe: 'تحویل',
	pruefung: 'امتحان',
	praesenz: 'جلسه',
	gruppe: 'گروهی',
	info: 'اطلاع',
};

/** Dated items first (by date, then time), undated items last. */
export async function sortedDeadlines(): Promise<Deadline[]> {
	const all = (await getCollection('deadlines')).map((e) => e.data);
	return all.sort((a, b) => {
		if (!a.date) return b.date ? 1 : 0;
		if (!b.date) return -1;
		return `${a.date} ${a.time ?? ''}`.localeCompare(`${b.date} ${b.time ?? ''}`);
	});
}

const dayFmt = new Intl.DateTimeFormat('fa-IR', {
	calendar: 'gregory',
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	timeZone: 'UTC',
});
const monthFmt = new Intl.DateTimeFormat('fa-IR', { calendar: 'gregory', month: 'long', year: 'numeric', timeZone: 'UTC' });

export const formatDay = (iso: string) => dayFmt.format(new Date(`${iso}T00:00:00Z`));
export const formatMonth = (iso: string) => monthFmt.format(new Date(`${iso}T00:00:00Z`));
