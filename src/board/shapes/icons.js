// SVG-ikoner øverst til høyre i elementene (22x16), etter notasjonen i ArchiMate 4.
import { createElement as h } from 'react'

const S = { stroke: '#000', fill: 'none', strokeWidth: 1.2, strokeLinejoin: 'round' }
const W = '#fff'

const interfaceIcon = [
	['circle', { cx: 15, cy: 8, r: 4.5 }],
	['path', { d: 'M2 8h8.5' }],
]

export const ICONS = {
	// Common
	role: [
		['path', { d: 'M6 3h10 M6 13h10 M6 3a2 5 0 0 0 0 10' }],
		['ellipse', { cx: 16, cy: 8, rx: 2, ry: 5 }],
	],
	collaboration: [
		['circle', { cx: 8, cy: 8, r: 5.5 }],
		['circle', { cx: 14, cy: 8, r: 5.5 }],
	],
	path: [['path', { d: 'M5 8h12', strokeDasharray: '2 2' }], ['path', { d: 'M6 4l-4 4 4 4 M16 4l4 4-4 4' }]],
	service: [['rect', { x: 2, y: 3, width: 18, height: 10, rx: 5 }]],
	process: [['path', { d: 'M2 6h12v-3l6 5-6 5v-3h-12z' }]],
	function: [['path', { d: 'M5 6l6-4 6 4v9l-6-4-6 4z' }]],
	event: [['path', { d: 'M3 3h12a5 5 0 0 1 0 10h-12l3.5-5z' }]],
	location: [
		['path', { d: 'M11 15c-3.5-4.5-5-7-5-9a5 5 0 0 1 10 0c0 2-1.5 4.5-5 9z' }],
		['circle', { cx: 11, cy: 6, r: 1.6 }],
	],
	// Motivation
	driver: [
		['circle', { cx: 11, cy: 8, r: 5.5 }],
		['circle', { cx: 11, cy: 8, r: 1.3, fill: '#000' }],
		['path', { d: 'M11 0.5v15 M3.5 8h15 M5.7 2.7l10.6 10.6 M16.3 2.7l-10.6 10.6' }],
	],
	assessment: [
		['circle', { cx: 9, cy: 6.5, r: 4.5 }],
		['path', { d: 'M12.2 9.7l5.8 5.8' }],
	],
	goal: [
		['circle', { cx: 11, cy: 8, r: 7 }],
		['circle', { cx: 11, cy: 8, r: 4.2 }],
		['circle', { cx: 11, cy: 8, r: 1.4, fill: '#000' }],
	],
	outcome: [
		['circle', { cx: 10, cy: 9, r: 6 }],
		['circle', { cx: 10, cy: 9, r: 3.2 }],
		['circle', { cx: 10, cy: 9, r: 1, fill: '#000' }],
		['path', { d: 'M10 9l9-8 M15.5 1.2l3.5-0.2-0.2 3.5' }],
	],
	principle: [
		['rect', { x: 5, y: 1, width: 12, height: 14 }],
		['path', { d: 'M11 3.5v6.5', strokeWidth: 2 }],
		['circle', { cx: 11, cy: 12.5, r: 1, fill: '#000' }],
	],
	requirement: [['path', { d: 'M6 3h14l-4 10h-14z' }]],
	// Strategy
	resource: [
		['rect', { x: 2, y: 4, width: 15, height: 9, rx: 2 }],
		['path', { d: 'M17 6.5h2.5v4h-2.5 M6 6.5v4 M9 6.5v4 M12 6.5v4' }],
	],
	capability: [
		['path', { d: 'M3 15h15v-12h-5v4h-5v4h-5z M8 11v4 M13 7v8 M8 11h10 M13 7h5' }],
	],
	valueStream: [['path', { d: 'M2 3h14l4 5-4 5h-14l4-5z' }]],
	course: [
		['circle', { cx: 14, cy: 6, r: 4.5 }],
		['circle', { cx: 14, cy: 6, r: 1.6, fill: '#000' }],
		['path', { d: 'M2 15c1-5 3-7 7-7.5', strokeDasharray: '2 1.5' }],
		['path', { d: 'M7 5.5l2.5 2-2 2.5' }],
	],
	// Business og Application
	actor: [
		['circle', { cx: 11, cy: 3, r: 2.5 }],
		['path', { d: 'M11 5.5v5 M7 7.5h8 M11 10.5l-3 5 M11 10.5l3 5' }],
	],
	interface: interfaceIcon,
	component: [
		['rect', { x: 6, y: 1, width: 14, height: 14 }],
		['rect', { x: 3, y: 3.5, width: 6, height: 3, fill: W }],
		['rect', { x: 3, y: 9.5, width: 6, height: 3, fill: W }],
	],
	// Technology og fysisk
	node: [['path', { d: 'M2 5h14v10h-14z M2 5l3-3h14l-3 3 M16 15l3-3v-10' }]],
	device: [
		['rect', { x: 4, y: 1, width: 14, height: 10, rx: 1.5 }],
		['path', { d: 'M7 11l-4 4h16l-4-4' }],
	],
	systemSoftware: [
		['circle', { cx: 12.5, cy: 7, r: 5.5 }],
		['path', { d: 'M8.6 3.2a5.5 5.5 0 1 0 6.2 8.7' }],
	],
	network: [
		['path', { d: 'M7 3h12l-4 10h-12z' }],
		['circle', { cx: 7, cy: 3, r: 1.6, fill: '#000' }],
		['circle', { cx: 19, cy: 3, r: 1.6, fill: '#000' }],
		['circle', { cx: 15, cy: 13, r: 1.6, fill: '#000' }],
		['circle', { cx: 3, cy: 13, r: 1.6, fill: '#000' }],
	],
	artifact: [['path', { d: 'M6 1h7l4 4v10h-11z M13 1v4h4' }]],
	equipment: [
		['circle', { cx: 8, cy: 10, r: 3.5 }],
		['path', { d: 'M8 4.5v2 M8 13.5v2 M2.5 10h2 M11.5 10h2 M4.1 6.1l1.4 1.4 M10.5 12.5l1.4 1.4 M4.1 13.9l1.4-1.4 M10.5 7.5l1.4-1.4' }],
		['circle', { cx: 16, cy: 4.5, r: 2.3 }],
		['path', { d: 'M16 0.8v1.4 M16 6.8v1.4 M12.3 4.5h1.4 M18.3 4.5h1.4' }],
	],
	facility: [['path', { d: 'M2 15v-13h3v7l4.5-3v3l4.5-3v3l4.5-3v9z' }]],
	distribution: [['path', { d: 'M4 6h14 M4 10h14 M6.5 3l-4 5 4 5 M15.5 3l4 5-4 5' }]],
	material: [['path', { d: 'M7 2h8l4 6-4 6h-8l-4-6z M8.5 4.5h5 M15.5 6.5l1.7 2.5 M8 12.5l-1.7-2.5' }]],
	// Implementation and Migration
	workPackage: [['path', { d: 'M15.5 3.2a6 6 0 1 0 1.5 5.3 M16.5 0.5l-1 2.9 3 0.6' }]],
	plateau: [['path', { d: 'M8 3h12 M5 8h12 M2 13h12', strokeWidth: 2 }]],
}

/** Ikonets deler som React-elementer, til bruk inne i en annen SVG. */
export function iconParts(kind) {
	const parts = ICONS[kind]
	if (!parts) return []
	return parts.map(([tag, attrs], i) => h(tag, { key: i, ...S, ...attrs }))
}

/** Frittstående ikon, plassert øverst til høyre i en relativ boks. */
export function icon(kind) {
	if (!ICONS[kind]) return null
	return h(
		'svg',
		{ width: 22, height: 16, viewBox: '0 0 22 16', style: { position: 'absolute', top: 4, right: 4 } },
		...iconParts(kind)
	)
}
