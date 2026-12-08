// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { ion } from 'starlight-ion-theme';
import { satteri } from '@astrojs/markdown-satteri';
import { courseRouteLinks, externalLinks, siteBase, siteBaseLinks, siteOrigin } from './plugins/course-links.mjs';

// https://astro.build/config
export default defineConfig({
	site: siteOrigin,
	base: siteBase,
	markdown: {
		processor: satteri({
			mdastPlugins: [courseRouteLinks],
			hastPlugins: [siteBaseLinks, externalLinks],
		}),
	},
	integrations: [
		starlight({
			plugins: [
				ion({
					footer: {
						text: '课程代码与英文讲义 © 2026 Aarambh Dev Hub，MIT License。本站是配套中文讲解。',
					},
				}),
			],
			title: {
				'zh-CN': 'Axum 全套课程',
				en: 'Axum Full Course',
			},
			defaultLocale: 'root',
			locales: {
				root: { label: '简体中文', lang: 'zh-CN' },
				en: { label: 'English', lang: 'en' },
			},
			social: [
				{
					icon: 'github',
					label: 'GitHub',
					href: 'https://github.com/lotusding/axum-full-course',
				},
				{
					icon: 'youtube',
					label: 'YouTube',
					href: 'https://youtube.com/@AarambhDevHub',
				},
			],
			sidebar: [
				{
					label: '第一部分 · 基础',
					translations: { en: 'Part 1 · Foundations' },
					items: [{ autogenerate: { directory: 'modules' } }],
				},
			],
			credits: true,
		}),
	],
});
