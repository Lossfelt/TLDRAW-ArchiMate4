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
