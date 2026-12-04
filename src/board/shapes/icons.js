// SVG-ikoner øverst til høyre i elementene (22x16).
import { createElement as h } from 'react'

const S = { stroke: '#000', fill: 'none', strokeWidth: 1.2 }

const PATHS = {
	actor: [
		['circle', { cx: 11, cy: 3, r: 2.5 }],
		['path', { d: 'M11 5.5v5 M7 7.5h8 M11 10.5l-3 5 M11 10.5l3 5' }],
	],
	role: [
		['path', { d: 'M6 3h10 M6 13h10 M6 3a2 5 0 0 0 0 10' }],
		['ellipse', { cx: 16, cy: 8, rx: 2, ry: 5 }],
	],
	process: [['path', { d: 'M2 6h12v-3l6 5-6 5v-3h-12z' }]],
	component: [
		['rect', { x: 6, y: 1, width: 14, height: 14 }],
		['rect', { x: 3, y: 3.5, width: 6, height: 3, fill: '#fff' }],
		['rect', { x: 3, y: 9.5, width: 6, height: 3, fill: '#fff' }],
	],
	service: [['rect', { x: 2, y: 3, width: 18, height: 10, rx: 5 }]],
	node: [['path', { d: 'M2 5h14v10h-14z M2 5l3-3h14l-3 3 M16 15l3-3v-10' }]],
}

export function icon(kind) {
	const parts = PATHS[kind]
	if (!parts) return null
	return h(
		'svg',
		{ width: 22, height: 16, viewBox: '0 0 22 16', style: { position: 'absolute', top: 4, right: 4 } },
		...parts.map(([tag, attrs], i) => h(tag, { key: i, ...S, ...attrs }))
	)
}
