// Typer mellom ArchiMate 4 (dette biblioteket) og Exchange Format 3.1/3.2, som er den
// siste publiserte versjonen av formatet (namespace http://www.opengroup.org/xsd/archimate/3.0/).
// Import følger spesifikasjonens Appendix E.4 (migrering fra 3.2 til 4).
import { ELEMENT_TYPES, defaultLayer } from '../board/model/elements.js'
import { JUNCTION_TYPES } from '../board/model/junction.js'

// Generiske v4-elementer som var lagdelte i v3: eksporteres med lagprefiks.
const LAYERED = ['Process', 'Function', 'Event', 'Service', 'Collaboration']
const PREFIX = { business: 'Business', application: 'Application', technology: 'Technology' }

/** v4-type og lag til xsi:type i 3.1. */
export function exportType(type, layer) {
	if (type === 'Role') return 'BusinessRole'
	if (type === 'CourseofAction') return 'CourseOfAction'
	if (type === 'Event' && layer === 'implementation') return 'ImplementationEvent'
	if (LAYERED.includes(type)) return (PREFIX[layer] ?? 'Business') + type
	return type
}

// Fjernede v3.2-elementer og spesifikasjonens forslag (E.4). `note` forklarer valget.
const REMOVED = {
	Constraint: { type: 'Requirement', note: 'Constraint er fjernet i v4: importert som Requirement (E.4)' },
	Contract: { type: 'BusinessObject', note: 'Contract er fjernet i v4: importert som BusinessObject (E.4)' },
	Gap: { type: 'Deliverable', note: 'Gap er fjernet i v4: importert som Deliverable (E.4 tillater også Assessment, velg etter mening)' },
	Representation: { type: 'Material', note: 'Representation er fjernet i v4: importert som Material (E.4 tillater også DataObject eller Artifact, velg etter mening)' },
}

/**
 * xsi:type i 3.1 (eller v4-navn) til v4: { type, layer, note? }, eller null hvis ukjent.
 */
export function importType(xsiType) {
	if (xsiType === 'Path') return { type: 'Path', layer: 'technology' } // teknologilaget i v3
	if (xsiType in ELEMENT_TYPES || xsiType in JUNCTION_TYPES) return { type: xsiType, layer: defaultLayer(xsiType) }
	if (xsiType === 'CourseOfAction') return { type: 'CourseofAction', layer: 'strategy' }
	if (xsiType === 'BusinessRole') return { type: 'Role', layer: 'business' }
	if (xsiType === 'ImplementationEvent') return { type: 'Event', layer: 'implementation' }
	if (xsiType in REMOVED) {
		const { type, note } = REMOVED[xsiType]
		return { type, layer: defaultLayer(type), note }
	}
	const m = /^(Business|Application|Technology)(\w+)$/.exec(xsiType)
	if (m) {
		const layer = m[1].toLowerCase()
		if (LAYERED.includes(m[2])) return { type: m[2], layer }
		if (m[2] === 'Interaction') return { type: 'Process', layer, note: `${xsiType} er fjernet i v4: importert som Process (E.4 tillater også Function)` }
	}
	return null
}

/** True hvis 3.1-typen alene ikke gir tilbake samme v4-type og lag ved import. */
export function lossyExport(type, layer) {
	const back = importType(exportType(type, layer))
	return !back || back.type !== type || back.layer !== layer
}

export const ACCESS_EXPORT = { write: 'Write', read: 'Read', readwrite: 'ReadWrite', access: 'Access' }
export const ACCESS_IMPORT = Object.fromEntries(Object.entries(ACCESS_EXPORT).map(([k, v]) => [v, k]))
