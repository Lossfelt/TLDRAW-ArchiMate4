// ArchiMate 4-elementtyper i prototypen. Nøklene matcher data/relationships.json.
// domain: hvilket domene typen er definert i (Common-elementer brukes på alle lag).
export const ELEMENT_TYPES = {
	BusinessActor: { domain: 'business', icon: 'actor', label: 'Business Actor' },
	Role: { domain: 'common', icon: 'role', label: 'Role' },
	Process: { domain: 'common', icon: 'process', label: 'Process' },
	ApplicationComponent: { domain: 'application', icon: 'component', label: 'Application Component' },
	Service: { domain: 'common', icon: 'service', label: 'Service' },
	Node: { domain: 'technology', icon: 'node', label: 'Node' },
}

// Farger per lag. Konvensjon fra spesifikasjonens eksempler (§3.6), uten semantikk.
export const LAYER_FILL = {
	business: '#ffffb5',
	application: '#b5ffff',
	technology: '#c9e7b7',
	common: '#e0dcd5',
}

export const LAYERS = Object.keys(LAYER_FILL)

// Common-elementer arver farge fra laget de brukes i (props.layer).
export function fillFor(elementType, layer) {
	const def = ELEMENT_TYPES[elementType]
	return LAYER_FILL[layer] ?? LAYER_FILL[def?.domain] ?? LAYER_FILL.common
}

// Standardlag når et element opprettes.
export function defaultLayer(elementType) {
	const domain = ELEMENT_TYPES[elementType]?.domain
	return domain === 'common' ? 'business' : domain ?? 'common'
}
