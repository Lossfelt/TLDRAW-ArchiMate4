// De 42 elementtypene i ArchiMate 4. Nøklene matcher data/relationships.json.
// domain: hvor typen er definert (Common-elementer brukes på alle lag).
// outline: omriss i boksnotasjon (se model/outlines.js). icon: ikon øverst til høyre.
const el = (domain, label, outline, icon) => ({ domain, label, outline, icon })

export const ELEMENT_TYPES = {
	// Common
	Role: el('common', 'Role', 'rect', 'role'),
	Collaboration: el('common', 'Collaboration', 'rect', 'collaboration'),
	Path: el('common', 'Path', 'rect', 'path'),
	Service: el('common', 'Service', 'rounded', 'service'),
	Process: el('common', 'Process', 'rounded', 'process'),
	Function: el('common', 'Function', 'rounded', 'function'),
	Event: el('common', 'Event', 'rounded', 'event'),
	Grouping: el('common', 'Grouping', 'grouping', null),
	Location: el('common', 'Location', 'rect', 'location'),
	// Motivation
	Stakeholder: el('motivation', 'Stakeholder', 'oct', 'role'),
	Driver: el('motivation', 'Driver', 'oct', 'driver'),
	Assessment: el('motivation', 'Assessment', 'oct', 'assessment'),
	Goal: el('motivation', 'Goal', 'oct', 'goal'),
	Outcome: el('motivation', 'Outcome', 'oct', 'outcome'),
	Principle: el('motivation', 'Principle', 'oct', 'principle'),
	Requirement: el('motivation', 'Requirement', 'oct', 'requirement'),
	Meaning: el('motivation', 'Meaning', 'cloud', null),
	Value: el('motivation', 'Value', 'ellipse', null),
	// Strategy
	Resource: el('strategy', 'Resource', 'rect', 'resource'),
	Capability: el('strategy', 'Capability', 'rounded', 'capability'),
	ValueStream: el('strategy', 'Value Stream', 'rounded', 'valueStream'),
	CourseofAction: el('strategy', 'Course of Action', 'rounded', 'course'),
	// Business
	BusinessActor: el('business', 'Business Actor', 'rect', 'actor'),
	BusinessInterface: el('business', 'Business Interface', 'rect', 'interface'),
	BusinessObject: el('business', 'Business Object', 'object', null),
	Product: el('business', 'Product', 'product', null),
	// Application
	ApplicationComponent: el('application', 'Application Component', 'rect', 'component'),
	ApplicationInterface: el('application', 'Application Interface', 'rect', 'interface'),
	DataObject: el('application', 'Data Object', 'object', null),
	// Technology (inkl. fysiske elementer)
	Node: el('technology', 'Node', 'rect', 'node'),
	Device: el('technology', 'Device', 'rect', 'device'),
	SystemSoftware: el('technology', 'System Software', 'rect', 'systemSoftware'),
	TechnologyInterface: el('technology', 'Technology Interface', 'rect', 'interface'),
	CommunicationNetwork: el('technology', 'Communication Network', 'rect', 'network'),
	Artifact: el('technology', 'Artifact', 'rect', 'artifact'),
	Equipment: el('technology', 'Equipment', 'rect', 'equipment'),
	Facility: el('technology', 'Facility', 'rect', 'facility'),
	DistributionNetwork: el('technology', 'Distribution Network', 'rect', 'distribution'),
	Material: el('technology', 'Material', 'rect', 'material'),
	// Implementation and Migration
	WorkPackage: el('implementation', 'Work Package', 'rounded', 'workPackage'),
	Deliverable: el('implementation', 'Deliverable', 'deliverable', null),
	Plateau: el('implementation', 'Plateau', 'rect', 'plateau'),
}

export const DOMAINS = [
	['common', 'Common'],
	['motivation', 'Motivation'],
	['strategy', 'Strategy'],
	['business', 'Business'],
	['application', 'Application'],
	['technology', 'Technology'],
	['implementation', 'Implementation & Migration'],
]

// Farger per lag. Konvensjon fra spesifikasjonens eksempler (§3.6), uten semantikk.
export const LAYER_FILL = {
	motivation: '#ccccff',
	strategy: '#f5deaa',
	business: '#ffffb5',
	application: '#b5ffff',
	technology: '#c9e7b7',
	implementation: '#ffe0e0',
	common: '#e0dcd5',
}

export const LAYERS = Object.keys(LAYER_FILL)

import { NOTE, NOTE_DEF, NOTE_FILL } from './note.js'

// Junctions er ikke elementer, men tegnes og kobles som dem (se model/junction.js).
const JUNCTION_DEFS = {
	AndJunction: { domain: 'junction', label: 'And Junction', outline: 'junction', icon: null },
	OrJunction: { domain: 'junction', label: 'Or Junction', outline: 'junction', icon: null },
}

/** Definisjon for en elementtype eller junction. */
export const typeDef = (type) => ELEMENT_TYPES[type] ?? JUNCTION_DEFS[type] ?? (type === NOTE ? NOTE_DEF : undefined)

// Grouping og Location hører ikke til et bestemt lag.
const LAYERLESS = new Set(['Grouping', 'Location'])

/** Common-elementer (unntatt Grouping og Location) kan høre til et lag, som gir fargen. */
export const hasLayerChoice = (elementType) => ELEMENT_TYPES[elementType]?.domain === 'common' && !LAYERLESS.has(elementType)

// Common-elementer arver farge fra laget de brukes i (props.layer).
export function fillFor(elementType, layer) {
	if (elementType === 'Grouping') return 'none'
	if (elementType === NOTE) return NOTE_FILL
	if (elementType === 'AndJunction') return '#000'
	if (elementType === 'OrJunction') return '#fff'
	const def = ELEMENT_TYPES[elementType]
	return LAYER_FILL[layer] ?? LAYER_FILL[def?.domain] ?? LAYER_FILL.common
}

// Standardlag når et element opprettes.
/**
 * Kort visningsnavn til paneler og menyer: første linje, eller første setning hvis
 * den er kort nok, ellers avkortet ved et ordskille med «…».
 */
export function shortName(name, max = 40) {
	const first = (name || '').split('\n')[0].trim()
	const sentence = first.match(/^(.+?)[.:;!?](\s|$)/)?.[1]
	const text = sentence && sentence.length <= max ? sentence : first
	if (text.length <= max) return text
	const cut = text.slice(0, max)
	const space = cut.lastIndexOf(' ')
	return (space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s,.;:(-]+$/, '') + '…'
}

/** Kort navn på et element, eller typen når det mangler navn. */
export const shapeLabel = (s) => shortName(s.props.name) || s.props.elementType

export function defaultLayer(elementType) {
	if (LAYERLESS.has(elementType) || JUNCTION_DEFS[elementType] || elementType === NOTE) return 'common'
	const domain = ELEMENT_TYPES[elementType]?.domain
	return domain === 'common' ? 'business' : domain ?? 'common'
}
