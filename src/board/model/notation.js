// Relasjonsnotasjon: linjestil, hode ved kilde, hode ved mål (ArchiMate 4, kap. 5).
export const NOTATION = {
	Composition: { dash: null, start: 'diamondFilled', end: null },
	Aggregation: { dash: null, start: 'diamondHollow', end: null },
	Assignment: { dash: null, start: 'dot', end: 'arrowFilled' },
	Realization: { dash: '6 4', start: null, end: 'triangleHollow' },
	Serving: { dash: null, start: null, end: 'arrowOpen' },
	Access: { dash: '2 3', start: null, end: 'arrowOpenSmall' },
	Influence: { dash: '6 4', start: null, end: 'arrowOpen' },
	Triggering: { dash: null, start: null, end: 'triangleFilled' },
	Flow: { dash: '6 4', start: null, end: 'triangleFilled' },
	Specialization: { dash: null, start: null, end: 'triangleHollow' },
	Association: { dash: null, start: null, end: null },
}

export const RELATION_TYPES = Object.keys(NOTATION)

// Kobling til et notat (model/note.js): ikke en ArchiMate-relasjon.
const CONNECTION_NOTATION = { dash: '4 3', start: null, end: null }

// Varianter (props på relasjonen). Access: pilen viser skriving (mot objektet), lesing
// (mot den aktive parten), begge eller ingen (uspesifisert). Influence: fortegn/styrke
// som etikett, tom = uspesifisert (§5.2.3). Association: rettet med halv pilspiss.
export const ACCESS_TYPES = ['write', 'read', 'readwrite', 'access']
export const ACCESS_LABEL = { write: 'Write', read: 'Read', readwrite: 'Read/write', access: 'Access' }
export const INFLUENCE_STRENGTHS = ['', '++', '+', '0', '-', '--']

/** Notasjon for en relasjon med varianter: {dash, start, end, label}. */
export function notationFor(relType, { accessType = 'write', strength = '', directed = false } = {}) {
	const n = { label: '', ...(NOTATION[relType] ?? (relType === 'Connection' ? CONNECTION_NOTATION : NOTATION.Association)) }
	if (relType === 'Access') {
		const head = 'arrowOpenSmall'
		n.start = accessType === 'read' || accessType === 'readwrite' ? head : null
		n.end = accessType === 'write' || accessType === 'readwrite' ? head : null
	}
	if (relType === 'Influence') n.label = strength
	if (relType === 'Association' && directed) n.end = 'halfArrow'
	return n
}
