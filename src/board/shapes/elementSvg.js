// Tegner et element (omriss, indre linjer og ikon) som SVG. Deles av shapen,
// eksporten og forhåndsvisningene i paletten.
import { createElement as h } from 'react'
import { ELEMENT_TYPES, fillFor } from '../model/elements.js'
import { outlinePath, innerPath } from '../model/outlines.js'
import { iconParts } from './icons.js'

const STROKE = { stroke: '#000', strokeWidth: 1, vectorEffect: 'non-scaling-stroke' }

/** SVG-delene for et element på w x h, uten ytre <svg>. */
export function elementParts(elementType, layer, w, h_) {
	const def = ELEMENT_TYPES[elementType]
	const kind = def?.outline ?? 'rect'
	const dash = kind === 'grouping' ? { strokeDasharray: '6 3' } : {}
	const inner = innerPath(kind, w, h_)
	const parts = [h('path', { key: 'o', d: outlinePath(kind, w, h_), fill: fillFor(elementType, layer), ...STROKE, ...dash })]
	if (inner) parts.push(h('path', { key: 'i', d: inner, fill: 'none', ...STROKE, ...dash }))
	if (def?.icon) parts.push(h('g', { key: 'c', transform: `translate(${w - 26} 4)` }, ...iconParts(def.icon)))
	return parts
}

/** Elementet som en frittstående SVG (fyller forelderen). */
export function ElementSvg({ elementType, layer, w, h: height, style }) {
	return h(
		'svg',
		{
			width: w,
			height,
			viewBox: `-1 -1 ${w + 2} ${height + 2}`,
			style: { position: 'absolute', left: -1, top: -1, width: w + 2, height: height + 2, overflow: 'visible', ...style },
		},
		...elementParts(elementType, layer, w, height)
	)
}
