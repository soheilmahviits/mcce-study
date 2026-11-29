// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { satteri } from '@astrojs/markdown-satteri';
import { isolateLatin } from './src/lib/isolate-latin.mjs';

// On GitHub Pages the workflow sets SITE and BASE (https://<owner>.github.io + /<repo>).
// Locally both fall back to a root deployment.
const site = process.env.SITE ?? 'http://localhost:4321';
const base = process.env.BASE ?? '/';

export default defineConfig({
	site,
	base,
	markdown: {
		// Sätteri is Astro's default Markdown processor; Starlight adds its own plugins to it as well.
		processor: satteri({ hastPlugins: [isolateLatin] }),
	},
	integrations: [
		starlight({
			title: 'MCCE · یادگیری',
			description: 'درس‌های ترم ۱ MCCE به فارسی، با اصطلاحات آلمانی و انگلیسی، آزمون و مرور',
			locales: {
				root: { label: 'فارسی', lang: 'fa', dir: 'rtl' },
			},
			customCss: ['@fontsource-variable/vazirmatn', './src/styles/rtl.css'],
			lastUpdated: false,
			pagination: true,
			sidebar: [
				{
					label: 'داشبورد',
					items: [
						{ label: 'خانه', slug: 'index' },
						{ label: 'برنامه‌ی ترم', slug: 'semesterplan' },
						{ label: 'مرور روزانه', link: '/review/' },
						{ label: 'واژه‌نامه', link: '/glossary/' },
						{ label: 'روش یادگیری', slug: 'methode' },
					],
				},
				{
					label: 'Virtualisierungstechnologien',
					items: [{ autogenerate: { directory: 'virt' } }],
				},
				{
					label: 'Secure Microservices',
					items: [{ autogenerate: { directory: 'sms' } }],
				},
			],
		}),
	],
});
