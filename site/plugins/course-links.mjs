import { defineHastPlugin, defineMdastPlugin } from 'satteri';

export const siteOrigin = 'https://lotusding.github.io';
export const siteBase = '/axum-full-course';

const route = /^\/[A-Za-z0-9._~/-]*(?:\?[A-Za-z0-9._~%=&+-]*)?$/;
const linkSections = new Set(['端点', 'Endpoints', '可运行的例子', 'Working Examples']);

/** Turn concrete routes in the endpoint table and working examples into links
 *  on this module's listen address, and repair a 127.0.0.1 autolink that swallowed
 *  the following `**` or fullwidth parenthesis. */
export function courseRouteLinks(ctx) {
	const port = ctx.source.match(/127\.0\.0\.1:(\d+)/);
	const origin = port ? `http://127.0.0.1:${port[1]}` : null;
	let section = '';

	return defineMdastPlugin({
		name: 'course-route-links',
		heading(node, visit) {
			if (node.depth === 2) section = visit.textContent(node);
		},
		inlineCode(node, visit) {
			if (!origin || !linkSections.has(section) || !route.test(node.value)) return;
			visit.replaceNode(node, {
				type: 'link',
				url: `${origin}${node.value}`,
				children: [{ type: 'text', value: node.value }],
			});
		},
		link(node, visit) {
			const found = String(node.url).match(/^(https?:\/\/127\.0\.0\.1:\d+)(.*)$/);
			if (!found || !found[2]) return;
			let rest = found[2];
			try {
				if (rest.includes('%')) rest = decodeURIComponent(rest);
			} catch {
				// Keep the raw suffix when it is not valid percent-encoding.
			}
			// A real path, including ?query, stays. Only repair an autolink that swallowed ** or （.
			if (rest.startsWith('/') && !/[*（）]/.test(rest)) return;
			const clean = found[1];
			if (rest.startsWith('**')) rest = rest.slice(2);
			visit.setProperty(node, 'url', clean);
			visit.setProperty(node, 'children', [{ type: 'text', value: clean }]);
			const parent = visit.parent(node);
			const index = visit.indexOf(node);
			const previous = parent && index !== undefined ? parent.children?.[index - 1] : undefined;
			if (previous?.type === 'text' && previous.value.endsWith('**')) {
				visit.setProperty(previous, 'value', previous.value.slice(0, -2));
			}
			if (rest) visit.insertAfter(node, { type: 'text', value: rest });
		},
	});
}

/** Prefix root-relative links and images with the GitHub Pages project path.
 *  Starlight already prefixes its own navigation. */
export const siteBaseLinks = defineHastPlugin({
	name: 'site-base-links',
	element: {
		filter: ['a', 'img'],
		visit(node, ctx) {
			for (const attr of ['href', 'src']) {
				const current = node.properties?.[attr];
				const value = Array.isArray(current) ? current[0] : current;
				if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) continue;
				if (value === siteBase || value.startsWith(`${siteBase}/`)) continue;
				ctx.setProperty(node, attr, `${siteBase}${value}`);
			}
		},
	},
});

/** Open http(s) links in a new tab. Relative documentation links stay in place. */
export const externalLinks = defineHastPlugin({
	name: 'external-links',
	element: {
		filter: ['a'],
		visit(node, ctx) {
			const href = node.properties?.href;
			const value = Array.isArray(href) ? href[0] : href;
			if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) return;
			ctx.setProperty(node, 'target', '_blank');
			ctx.setProperty(node, 'rel', 'noopener noreferrer');
		},
	},
});
