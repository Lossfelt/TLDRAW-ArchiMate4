// Ruter alle ArchiMate-relasjoner på nytt etter hver operasjon som endrer elementer,
// relasjoner eller bindinger. Rutene er avledet data og legges utenfor angre-historikken.
import { planRoutes } from './model/layout.js'
import { ELEMENT_SHAPE } from './shapes/elementShape.js'
import { RELATION_SHAPE, REL_BINDING, endpoints } from './shapes/relationShape.js'
import { isJunction } from './model/junction.js'
import { createAgentApi } from './agentApi.js'

const same = (u, v) => Math.abs(u - v) < 0.01

function samePoints(a, b) {
	return a.length === b.length && a.every((p, i) => same(p.x, b[i].x) && same(p.y, b[i].y))
}

function boundsChanged(prev, next) {
	return prev.x !== next.x || prev.y !== next.y || prev.props.w !== next.props.w || prev.props.h !== next.props.h || prev.parentId !== next.parentId
}

export function rerouteAll(editor) {
	const shapes = editor.getCurrentPageShapes()
	const elements = shapes
		.filter((s) => s.type === ELEMENT_SHAPE)
		.map((s) => {
			const b = editor.getShapePageBounds(s)
			const ancestors = editor.getShapeAncestors(s).map((p) => p.id)
			return { id: s.id, x: b.x, y: b.y, w: b.w, h: b.h, point: isJunction(s.props.elementType), ancestors }
		})
	const rels = shapes.filter((s) => s.type === RELATION_SHAPE)
	const input = rels
		.map((r) => {
			const ends = endpoints(editor, r)
			return ends && { id: r.id, sourceId: ends.source.id, targetId: ends.target.id, route: r.props.route, waypoints: r.props.waypoints }
		})
		.filter(Boolean)
	const plan = planRoutes(elements, input)
	const updates = []
	for (const r of rels) {
		const page = plan[r.id]
		if (!page) continue
		const o = page[0]
		const points = page.map((p) => ({ x: p.x - o.x, y: p.y - o.y }))
		if (same(r.x, o.x) && same(r.y, o.y) && samePoints(points, r.props.points)) continue
		updates.push({ id: r.id, type: r.type, x: o.x, y: o.y, props: { points } })
	}
	return updates
}

// Nesting-relasjonen (meta.nesting) gjelder bare så lenge elementet ligger i et element.
// tldraw kan selv flytte barn ut (f.eks. når de ikke lenger overlapper forelderen).
function staleNesting(editor, shape) {
	return shape.type === ELEMENT_SHAPE && shape.meta?.nesting && editor.getShape(shape.parentId)?.type !== ELEMENT_SHAPE
}

function clearStaleNesting(editor, shapes) {
	const updates = shapes
		.filter((s) => staleNesting(editor, s))
		.map((s) => ({ id: s.id, type: s.type, meta: { ...s.meta, nesting: null } }))
	if (updates.length) editor.updateShapes(updates)
}

export default function ({ editor, signal, app }) {
	// Grensesnitt for agenter og /exec (se agentApi.js). Hvert lerret har sitt eget vindu.
	globalThis.ArchiMate4 = createAgentApi(editor)
	signal.addEventListener('abort', () => delete globalThis.ArchiMate4)

	// På delte boards ruter bare verten, så klientene ikke skriver om hverandre.
	if (app?.board && app.board.isHost === false) return

	let dirty = true
	let applying = false
	const mark = () => {
		if (!applying) dirty = true
	}
	const apply = () => {
		dirty = false
		const updates = rerouteAll(editor)
		if (!updates.length) return
		applying = true
		try {
			editor.run(() => editor.updateShapes(updates), { history: 'ignore' })
		} finally {
			applying = false
		}
	}

	const isOurs = (s) => s.type === ELEMENT_SHAPE || s.type === RELATION_SHAPE
	const se = editor.sideEffects
	const offs = [
		se.registerAfterCreateHandler('shape', (s) => isOurs(s) && mark()),
		se.registerAfterDeleteHandler('shape', (s) => isOurs(s) && mark()),
		se.registerAfterChangeHandler('shape', (prev, next) => {
			if (next.type === ELEMENT_SHAPE && boundsChanged(prev, next)) mark()
			if (prev.parentId !== next.parentId && staleNesting(editor, next)) clearStaleNesting(editor, [next])
			if (next.type === RELATION_SHAPE && (prev.props.waypoints !== next.props.waypoints || prev.props.route !== next.props.route)) mark()
		}),
		se.registerAfterCreateHandler('binding', (b) => b.type === REL_BINDING && mark()),
		se.registerAfterDeleteHandler('binding', (b) => b.type === REL_BINDING && mark()),
		se.registerAfterChangeHandler('binding', (prev, next) => next.type === REL_BINDING && prev.props.terminal !== next.props.terminal && mark()),
		// Bare gjeldende side rutes; andre sider (f.eks. fra import) rutes når de vises.
		se.registerAfterChangeHandler('instance', (prev, next) => prev.currentPageId !== next.currentPageId && mark()),
		se.registerOperationCompleteHandler(() => dirty && apply()),
	]
	signal.addEventListener('abort', () => offs.forEach((off) => off()))
	const allShapes = editor.getPages().flatMap((p) => [...editor.getPageShapeIds(p)].map((id) => editor.getShape(id)))
	clearStaleNesting(editor, allShapes.filter(Boolean))
	apply()
}
