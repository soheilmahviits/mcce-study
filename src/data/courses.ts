// Courses of MCCE semester 1 (WS 2026). `examLang` is the language quiz statements are written in.
// `examDate` caps review intervals so nothing is scheduled after the course's main exam.

export const COURSE_IDS = [
	'virt',
	'ccc',
	'aktt',
	'audit',
	'dsr',
	'dmm',
	'dc11',
	'fin',
	'impcc',
	'sms',
] as const;

export type CourseId = (typeof COURSE_IDS)[number];

export interface Course {
	id: CourseId;
	title: string;
	short: string;
	ects: string;
	examLang: 'de' | 'en';
	examDate: string | null;
}

export const COURSES: Record<CourseId, Course> = {
	virt: {
		id: 'virt',
		title: 'Virtualisierungstechnologien (ILV + PT)',
		short: 'VIRT',
		ects: '3 + 6',
		examLang: 'de',
		examDate: null,
	},
	ccc: {
		id: 'ccc',
		title: 'Einführung in Cloud Computing',
		short: 'CCIOT',
		ects: '1',
		examLang: 'de',
		examDate: '2026-12-18',
	},
	aktt: {
		id: 'aktt',
		title: 'Aktuelle Themen',
		short: 'AKTT',
		ects: '1',
		examLang: 'de',
		examDate: null,
	},
	audit: {
		id: 'audit',
		title: 'Auditverfahren und Normen',
		short: 'AUDNO',
		ects: '1',
		examLang: 'de',
		examDate: null,
	},
	dsr: {
		id: 'dsr',
		title: 'Datenschutz und Lizenzrecht',
		short: 'DALIR',
		ects: '2',
		examLang: 'de',
		examDate: '2027-01-09',
	},
	dmm: {
		id: 'dmm',
		title: 'Decision-Making Methods',
		short: 'DECMM',
		ects: '3',
		examLang: 'en',
		examDate: null,
	},
	dc11: {
		id: 'dc11',
		title: 'Deutsch C1.1',
		short: 'DC11',
		ects: '4',
		examLang: 'de',
		examDate: null,
	},
	fin: {
		id: 'fin',
		title: 'Finanzielle Methoden und Kalkulation',
		short: 'FIMEK',
		ects: '3',
		examLang: 'en',
		examDate: null,
	},
	impcc: {
		id: 'impcc',
		title: 'Impact of Cloud Computing on Organisations',
		short: 'IMPCC',
		ects: '3',
		examLang: 'de',
		examDate: null,
	},
	sms: {
		id: 'sms',
		title: 'Secure Microservices (ILV + PT)',
		short: 'SEC',
		ects: '3 + 4',
		examLang: 'de',
		examDate: '2026-12-05',
	},
};
