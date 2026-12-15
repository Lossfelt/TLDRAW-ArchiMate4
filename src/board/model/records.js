// Oppslag i tldraw-poster (fra fil eller store) uten tldraw: shapes, sider og relasjonsender.
// Brukes av lint og konverterne.

// Samme verdier som ELEMENT_SHAPE, RELATION_SHAPE og REL_BINDING i shapes/ (som importerer tldraw).
export const ELEMENT = 'archimate-element'
export const RELATION = 'archimate-relation'
export const BINDING = 'archimate-rel'

/** Indekserer poster: shapes (Map), sider sortert, relasjonsender og bindinger. */
export function indexRecords(records) {
	const shapes = new Map(records.filter((r) => r.typeName === 'shape').map((r) => [r.id, r]))
	const bindings = records.filter((r) => r.typeName === 'binding')
	const pages = records.filter((r) => r.typeName === 'page').sort((a, b) => (a.index < b.index ? -1 : a.index > b.index ? 1 : 0))
	const all = [...shapes.values()]
	const ends = relationEnds(shapes, bindings)
	// Relasjoner til et notat hører til visningen, ikke modellen (model/note.js).
	const isNoteShape = (s) => s?.props?.elementType === 'Note'
	const toNote = (r) => isNoteShape(ends.get(r.id)?.source) || isNoteShape(ends.get(r.id)?.target)
	return {
		shapes,
		bindings,
		pages,
		elements: all.filter((s) => s.type === ELEMENT && s.props.elementType !== 'Note'),
		relations: all.filter((s) => s.type === RELATION && !toNote(s)),
		// Notater og koblingene til dem hører til visningen, ikke modellen (model/note.js).
		notes: all.filter((s) => s.type === ELEMENT && s.props.elementType === 'Note'),
		connections: all.filter((s) => s.type === RELATION && toNote(s)),
		ends,
	}
}

/** Endene til hver relasjon: Map relId -> {source, target} (shapes, eller undefined). */
function relationEnds(shapes, bindings) {
	const ends = new Map()
	for (const b of bindings) {
		if (b.type !== BINDING) continue
		const e = ends.get(b.fromId) ?? {}
		e[b.props.terminal === 'start' ? 'source' : 'target'] = shapes.get(b.toId)
		ends.set(b.fromId, e)
	}
	return ends
}

/** Side for en shape, også når den ligger nestet i en annen shape. */
export function pageOf(shapes, s) {
	let p = s
	while (p && !p.parentId.startsWith('page:')) p = shapes.get(p.parentId)
	return p?.parentId ?? null
}

/** Øvre venstre hjørne i sidekoordinater (summerer foreldrenes posisjon; uten rotasjon). */
export function pagePosition(shapes, s) {
	let x = 0
	let y = 0
	for (let p = s; p; p = shapes.get(p.parentId)) {
		x += p.x
		y += p.y
	}
	return { x, y }
}
