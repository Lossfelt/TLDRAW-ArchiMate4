// Nesting: et element lagt inni et annet betyr en relasjon fra forelder til barn.
// Relasjonen lagres i barnets meta.nesting = { relType, relationshipId } og valideres
// mot B.5 som andre relasjoner. Ren logikk.
import { checkRelation, allowedRelations } from './validate.js'

// Mest vanlige tolkninger først (§3.5 og kap. 5: komposisjon og aggregering er typiske).
const PREFERRED = ['Composition', 'Aggregation', 'Assignment', 'Realization', 'Specialization']
const rank = (relType) => {
	const i = PREFERRED.indexOf(relType)
	return i < 0 ? PREFERRED.length : i
}

/** Relasjonstyper som er gyldige fra forelder til alle barna, direkte før utledet. */
export function nestingChoices(table, parentType, childTypes) {
	if (!childTypes.length) return []
	const per = childTypes.map((t) => new Map(allowedRelations(table, parentType, t).map((r) => [r.relType, r.status])))
	return [...per[0].keys()]
		.filter((relType) => per.every((m) => m.has(relType)))
		.map((relType) => ({ relType, status: per.some((m) => m.get(relType) === 'derived') ? 'derived' : 'direct' }))
		.sort((a, b) => (a.status === b.status ? rank(a.relType) - rank(b.relType) : a.status === 'direct' ? -1 : 1))
}

/**
 * Status for et nestet element: 'none' (ikke nestet i et element), 'missing' (nestet uten
 * relasjon), ellers status fra checkRelation.
 */
export function nestingStatus(table, parentType, childType, nesting) {
	if (!parentType) return 'none'
	if (!nesting?.relType) return 'missing'
	return checkRelation(table, parentType, nesting.relType, childType).status
}
