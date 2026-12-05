// Ruting av ArchiMate-relasjoner. Rutene er avledet data og skrives utenfor angre-historikken,
// unntatt når brukeren ber om ruting fra panelet (da kan Ctrl+Z angre).
//
// Automatisk ruting på (standard, lagres i dokumentet):
//   - etter hver endring rutes hele siden (planRoutes)
//   - mens et element dras eller endrer størrelse, rutes bare relasjonene til det, og hele
//     siden når det slippes
// Automatisk ruting av:
//   - relasjoner som lages eller kobles om, rutes hver for seg
//   - relasjonene til elementer som flyttes, beholder formen; bare endene følger med
// I begge modi: flyttes begge endene like langt (flere elementer dras sammen), flyttes hele
// ruten med, også manuelle knekkpunkter.
import { react } from 'tldraw'
import { planRoutes, followRoutes } from './model/layout.js'
import { ELEMENT_SHAPE } from './shapes/elementShape.js'
import { RELATION_SHAPE, REL_BINDING, endpoints } from './shapes/relationShape.js'
import { isJunction } from './model/junction.js'
import { addDelta, rigidShifts, shiftPoints } from './model/rigid.js'

const AUTO_KEY = 'archimateAutoRoute'
// Bruker et delvis søk lenger tid enn dette under dragning, følger linjene bare med resten av dragningen.
const DRAG_BUDGET_MS = 25

const same = (u, v) => Math.abs(u - v) < 0.01
const samePoints = (a, b) => a.length === b.length && a.every((p, i) => same(p.x, b[i].x) && same(p.y, b[i].y))
const boundsChanged = (prev, next) =>
	prev.x !== next.x || prev.y !== next.y || prev.props.w !== next.props.w || prev.props.h !== next.props.h || prev.parentId !== next.parentId

export const isAutoRoute = (editor) => editor.getDocumentSettings().meta?.[AUTO_KEY] !== false

function setAutoRoute(editor, on) {
	const meta = editor.getDocumentSettings().meta ?? {}
	editor.run(() => editor.updateDocumentSettings({ meta: { ...meta, [AUTO_KEY]: on } }), { history: 'ignore' })
}

const isDragging = (editor) => editor.isIn('select.translating') || editor.isIn('select.resizing')

function pageElements(editor) {
	return editor
		.getCurrentPageShapes()
		.filter((s) => s.type === ELEMENT_SHAPE)
		.map((s) => {
			const b = editor.getShapePageBounds(s)
			const ancestors = editor.getShapeAncestors(s).map((p) => p.id)
			return { id: s.id, x: b.x, y: b.y, w: b.w, h: b.h, point: isJunction(s.props.elementType), ancestors }
		})
}

function relationInput(editor, r) {
	const ends = endpoints(editor, r)
	if (!ends) return null
	const points = r.props.points.map((p) => ({ x: p.x + r.x, y: p.y + r.y }))
	return { id: r.id, sourceId: ends.source.id, targetId: ends.target.id, route: r.props.route, waypoints: r.props.waypoints, points }
}

/** Oppdateringer for relasjonene som har fått ny rute i `plan`. */
function toUpdates(editor, plan, extra = () => ({})) {
	const updates = []
	for (const [id, page] of Object.entries(plan)) {
		const r = editor.getShape(id)
		if (!r) continue
		const o = page[0]
		const points = page.map((p) => ({ x: p.x - o.x, y: p.y - o.y }))
		const more = extra(r)
		if (!Object.keys(more).length && same(r.x, o.x) && same(r.y, o.y) && samePoints(points, r.props.points)) continue
		updates.push({ id, type: RELATION_SHAPE, x: o.x, y: o.y, props: { ...more, points } })
	}
	return updates
}

const pageRelations = (editor) => editor.getCurrentPageShapes().filter((s) => s.type === RELATION_SHAPE)

/** Alle relasjonene på siden, rutet på nytt (som i dag ved automatisk ruting). */
export function rerouteAll(editor) {
	const input = pageRelations(editor).map((r) => relationInput(editor, r)).filter(Boolean)
	return toUpdates(editor, planRoutes(pageElements(editor), input))
}

/** Relasjonene til elementene (og til elementer nestet i dem) på siden. */
function relationsOf(editor, elementIds) {
	const ids = new Set()
	for (const id of elementIds) {
		if (!editor.getShape(id)) continue
		for (const d of editor.getShapeAndDescendantIds([id])) {
			for (const b of editor.getBindingsToShape(d, REL_BINDING)) ids.add(b.fromId)
		}
	}
	return ids
}

export function startRouting(editor, signal) {
	const touchedEls = new Set()
	const touchedRels = new Set()
	let full = true
	let applying = false
	let dragFollow = false // delvis søk ble for tregt i denne dragningen
	const deltas = new Map() // elementId → forflytning siden forrige apply, eller null (resize o.l.)

	const write = (updates, history = 'ignore') => {
		if (!updates.length) return
		applying = true
		try {
			editor.run(() => editor.updateShapes(updates), { history })
		} finally {
			applying = false
		}
	}

	/** Flytter relasjoner der begge endene er flyttet like langt, og returnerer id-ene. */
	function moveRigid() {
		if (!deltas.size) return new Set()
		// Nestede elementer følger forelderen uten at postene deres endres: gi dem forelderens forflytning.
		const all = new Map()
		for (const [id, d] of deltas) if (editor.getShape(id)) for (const sub of editor.getShapeAndDescendantIds([id])) addDelta(all, sub, d)
		deltas.clear()
		const rels = inputs(relationsOf(editor, all.keys()))
		const shifts = rigidShifts(all, rels)
		const updates = [...shifts].map(([id, d]) => {
			const r = editor.getShape(id)
			const wp = r.props.waypoints
			return { id, type: RELATION_SHAPE, x: r.x + d.dx, y: r.y + d.dy, props: wp.length ? { waypoints: shiftPoints(wp, d) } : {} }
		})
		write(updates)
		return new Set(shifts.keys())
	}

	const inputs = (ids) => [...ids].map((id) => editor.getShape(id)).filter((r) => r?.type === RELATION_SHAPE).map((r) => relationInput(editor, r)).filter(Boolean)

	function apply() {
		if (applying) return
		const auto = isAutoRoute(editor)
		const dragging = isDragging(editor)
		const rigid = moveRigid()
		if (auto && !dragging) {
			if (!full && !touchedEls.size && !touchedRels.size) return
			full = false
			touchedEls.clear()
			touchedRels.clear()
			dragFollow = false
			write(rerouteAll(editor))
			return
		}
		if (!touchedEls.size && !touchedRels.size) return
		const moved = relationsOf(editor, touchedEls)
		const fresh = new Set(touchedRels)
		touchedEls.clear()
		touchedRels.clear()
		for (const id of rigid) {
			moved.delete(id)
			fresh.delete(id)
		}
		const elements = pageElements(editor)
		let plan = {}
		if (auto) {
			// Under dragning: bare relasjonene til det som dras, og hele siden når det slippes.
			full = true
			const ids = new Set([...moved, ...fresh])
			if (!dragFollow) {
				const t = performance.now()
				plan = planRoutes(elements, inputs(ids))
				dragFollow = performance.now() - t > DRAG_BUDGET_MS
			} else plan = followRoutes(elements, inputs(ids))
		} else {
			for (const id of fresh) moved.delete(id)
			plan = { ...followRoutes(elements, inputs(moved)), ...planRoutes(elements, inputs(fresh)) }
		}
		write(toUpdates(editor, plan))
	}

	const isOurs = (s) => s.type === ELEMENT_SHAPE || s.type === RELATION_SHAPE
	const touch = (s) => {
		if (applying) return
		if (s.type === ELEMENT_SHAPE) touchedEls.add(s.id)
		else if (s.type === RELATION_SHAPE) touchedRels.add(s.id)
	}
	const se = editor.sideEffects
	const offs = [
		se.registerAfterCreateHandler('shape', (s) => isOurs(s) && (touch(s), (full = true))),
		se.registerAfterDeleteHandler('shape', (s) => isOurs(s) && !applying && (full = true)),
		se.registerAfterChangeHandler('shape', (prev, next) => {
			if (next.type === ELEMENT_SHAPE && boundsChanged(prev, next)) {
				touch(next)
				const translated = prev.parentId === next.parentId && prev.props.w === next.props.w && prev.props.h === next.props.h
				if (!applying) addDelta(deltas, next.id, translated ? { dx: next.x - prev.x, dy: next.y - prev.y } : null)
			}
			if (next.type === RELATION_SHAPE && (prev.props.waypoints !== next.props.waypoints || prev.props.route !== next.props.route)) touch(next)
		}),
		se.registerAfterCreateHandler('binding', (b) => b.type === REL_BINDING && !applying && touchedRels.add(b.fromId)),
		se.registerAfterDeleteHandler('binding', (b) => b.type === REL_BINDING && !applying && (full = true)),
		se.registerAfterChangeHandler('binding', (prev, next) => next.type === REL_BINDING && prev.props.terminal !== next.props.terminal && !applying && touchedRels.add(next.fromId)),
		// Bare gjeldende side rutes; andre sider (f.eks. fra import) rutes når de vises.
		se.registerAfterChangeHandler('instance', (prev, next) => prev.currentPageId !== next.currentPageId && (full = true)),
		// Bryteren slått på: ruter hele siden.
		se.registerAfterChangeHandler('document', (prev, next) => prev.meta?.[AUTO_KEY] !== next.meta?.[AUTO_KEY] && (full = true)),
		se.registerOperationCompleteHandler(apply),
		// Dragningen er ferdig: hele siden rutes (apply gjør det når den ser at dragningen er over).
		react('archimate.dragEnd', () => {
			if (!isDragging(editor)) queueMicrotask(apply)
		}),
	]
	signal.addEventListener('abort', () => offs.forEach((off) => off()))
	apply()

	return {
		isAuto: () => isAutoRoute(editor),
		setAuto: (on) => setAutoRoute(editor, on),
		/** Ruter siden på nytt som én handling som kan angres. `all`: også manuelt justerte relasjoner. */
		routePage({ all = false } = {}) {
			const rels = pageRelations(editor)
			const input = rels.map((r) => relationInput(editor, r)).filter(Boolean)
			if (all) for (const r of input) r.waypoints = []
			const plan = planRoutes(pageElements(editor), input)
			editor.markHistoryStoppingPoint('archimate-route-page')
			write(toUpdates(editor, plan, (r) => (all && r.props.waypoints.length ? { waypoints: [] } : {})), 'record')
			full = false
		},
	}
}
