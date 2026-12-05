// Junctions (ArchiMate 4, §5.5): And og Or kobler relasjoner av samme type. En kjede
// gjennom junctions er bare gyldig hvis en direkte relasjon av samme type mellom hver
// kilde og hvert mål også ville vært gyldig. Ren logikk.
import { checkRelation } from './validate.js'

export const JUNCTION_TYPES = {
	AndJunction: { label: 'And Junction' },
	OrJunction: { label: 'Or Junction' },
}

// Table B-1: relasjonstyper som kan gå via junction ("afinortv").
export const JUNCTION_RELATIONS = ['Access', 'Flow', 'Assignment', 'Influence', 'Association', 'Realization', 'Triggering', 'Serving']

export const isJunction = (type) => type in JUNCTION_TYPES

/** Grupperer junctions som henger sammen via relasjoner mellom junctions. */
function components(nodes, rels) {
	const parent = new Map()
	const find = (x) => {
		while (parent.get(x) !== x) x = parent.get(x)
		return x
	}
	for (const [id, type] of nodes) if (isJunction(type)) parent.set(id, id)
	for (const r of rels) {
		if (parent.has(r.source) && parent.has(r.target)) parent.set(find(r.source), find(r.target))
	}
	return { has: (id) => parent.has(id), root: find }
}

/**
 * Status for alle relasjoner som berører en junction.
 * @param nodes Map id -> elementtype (inkludert AndJunction/OrJunction)
 * @param rels [{id, source, target, relType}]
 * @returns Map relId -> {status: 'direct'|'derived'|'invalid', reason, lead}
 *   lead: relasjonen som skal vise feilmeldingen (én per gruppe, så tekstene ikke overlapper)
 */
export function junctionStatus(table, nodes, rels) {
	const comp = components(nodes, rels)
	const groups = new Map()
	const group = (root) => {
		if (!groups.has(root)) groups.set(root, { rels: [], sources: new Set(), targets: new Set() })
		return groups.get(root)
	}
	for (const r of rels) {
		const sj = comp.has(r.source)
		const tj = comp.has(r.target)
		if (!sj && !tj) continue
		const g = group(comp.root(sj ? r.source : r.target))
		g.rels.push(r)
		if (tj && !sj) g.sources.add(r.source)
		if (sj && !tj) g.targets.add(r.target)
	}
	const out = new Map()
	for (const g of groups.values()) {
		const lead = g.rels.map((r) => r.id).sort()[0]
		const result = { ...groupStatus(table, nodes, g), lead }
		for (const r of g.rels) out.set(r.id, result)
	}
	return out
}

function groupStatus(table, nodes, g) {
	const types = new Set(g.rels.map((r) => r.relType))
	if (types.size > 1) return { status: 'invalid', reason: `Blandede typer via junction: ${[...types].join(', ')}` }
	const [relType] = types
	if (!JUNCTION_RELATIONS.includes(relType)) return { status: 'invalid', reason: `${relType} kan ikke gå via junction` }
	let derived = false
	for (const s of g.sources) {
		for (const t of g.targets) {
			const { status } = checkRelation(table, nodes.get(s), relType, nodes.get(t))
			if (status === 'invalid' || status === 'unknown') {
				return { status: 'invalid', reason: `${nodes.get(s)} ${relType} ${nodes.get(t)} er ikke tillatt` }
			}
			if (status === 'derived') derived = true
		}
	}
	return { status: derived ? 'derived' : 'direct', reason: '' }
}

/** Relasjonstyper som kan legges til mellom source og target når minst én er en junction. */
export function junctionChoices(table, nodes, rels, sourceId, targetId) {
	return JUNCTION_RELATIONS.map((relType) => {
		const probe = { id: '__probe', source: sourceId, target: targetId, relType }
		const res = junctionStatus(table, nodes, [...rels, probe]).get('__probe')
		return res && res.status !== 'invalid' ? { relType, status: res.status } : null
	}).filter(Boolean)
}
