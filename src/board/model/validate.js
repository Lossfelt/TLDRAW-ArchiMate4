// Validering mot B.5-tabellen: {kilde: {mål: bokstaver}}.
// Stor bokstav = direkte relasjon, liten = utledet. 'g' dekker aggregation og composition.
export const REL_LETTER = {
	Access: 'a',
	Flow: 'f',
	Aggregation: 'g',
	Composition: 'g',
	Assignment: 'i',
	Influence: 'n',
	Association: 'o',
	Realization: 'r',
	Specialization: 's',
	Triggering: 't',
	Serving: 'v',
}

/** @returns {{status: 'direct'|'derived'|'invalid'|'unknown', cell: string}} */
export function checkRelation(table, sourceType, relType, targetType) {
	const letter = REL_LETTER[relType]
	const row = table[sourceType]
	if (!letter || !row || !(targetType in table)) return { status: 'unknown', cell: '' }
	const cell = row[targetType] ?? ''
	const hit = [...cell].find((c) => c.toLowerCase() === letter)
	if (!hit) return { status: 'invalid', cell }
	return { status: hit === letter.toUpperCase() ? 'direct' : 'derived', cell }
}

/** Alle tillatte relasjonstyper fra kilde til mål, med status. */
export function allowedRelations(table, sourceType, targetType) {
	return Object.keys(REL_LETTER)
		.map((relType) => ({ relType, ...checkRelation(table, sourceType, relType, targetType) }))
		.filter((r) => r.status === 'direct' || r.status === 'derived')
		.map(({ relType, status }) => ({ relType, status }))
}
