// Programmeringsgrensesnitt for agenter og /exec-snippets: globalThis.ArchiMate4.
// Bruker samme validering som paletten (B.5, junctions, nesting), men kaster feil i stedet
// for å vise meldinger, så et script ser hva som gikk galt. Se skills/archimate4-tldraw.
import { ELEMENT_SHAPE } from './shapes/elementShape.js'
import { RELATION_SHAPE, REL_BINDING } from './shapes/relationShape.js'
import { ELEMENT_TYPES, LAYERS, defaultLayer, typeDef } from './model/elements.js'
import { RELATION_TYPES, ACCESS_TYPES, INFLUENCE_STRENGTHS } from './model/notation.js'
import { fitAroundChildren } from './model/nesting.js'
import { isMultiplicity, MULT_HINT } from './model/multiplicity.js'
import { isJunction } from './model/junction.js'
import { lintRecords } from './model/lint.js'
import TABLE from './model/relationships.js'
import { LIB_VERSION } from './ui/palette.js'
import { addElement, createRelation, changeRelation, relationChoicesFor, nestingChoicesFor, setNesting, unnest, sizeFor } from './actions.js'

const fail = (msg) => {
	throw new Error(`ArchiMate4: ${msg}`)
}

/** `routing`: kontrolleren fra routing.js, eller null på delte lerreter der vi ikke er vert. */
export function createAgentApi(editor, routing = null) {
	const needRouting = () => routing ?? fail('bare verten for et delt lerret kan rute')
	const shape = (id, kind = ELEMENT_SHAPE) => {
		const s = editor.getShape(id)
		if (s?.type !== kind) fail(`${id} er ikke ${kind === ELEMENT_SHAPE ? 'et element' : 'en relasjon'} på dette lerretet`)
		return s
	}
	/** Valgfrie egenskaper på en relasjon, validert. Brukes av relate og update. */
	const relationProps = (rel, source, target, { accessType, strength, directed, route, name, sourceMultiplicity, targetMultiplicity }) => {
		if (accessType && !ACCESS_TYPES.includes(accessType)) fail(`ukjent accessType ${accessType}. Gyldige: ${ACCESS_TYPES.join(', ')}`)
		if (strength !== undefined && !INFLUENCE_STRENGTHS.includes(strength)) fail(`ukjent strength ${strength}. Gyldige: ${INFLUENCE_STRENGTHS.map((s) => `'${s}'`).join(', ')}`)
		if (route && route !== 'orthogonal' && route !== 'straight') fail(`ukjent route ${route}. Gyldige: orthogonal, straight`)
		const mult = (value, end, side) => {
			if (value === undefined) return undefined
			const s = String(value ?? '').trim()
			if (!isMultiplicity(s)) fail(`ugyldig ${side}Multiplicity «${s}». Bruk ${MULT_HINT}`)
			if (s && isJunction(end.props.elementType)) fail(`${side}Multiplicity gjelder ikke enden som er koblet til en junction`)
			return s
		}
		const sourceMult = mult(sourceMultiplicity, source, 'source')
		const targetMult = mult(targetMultiplicity, target, 'target')
		return {
			...(accessType && { accessType }), ...(strength !== undefined && { strength }), ...(directed !== undefined && { directed: Boolean(directed) }),
			...(route && { route, waypoints: [] }), ...(name !== undefined && { name: String(name ?? '') }),
			...(sourceMult !== undefined && { sourceMult }), ...(targetMult !== undefined && { targetMult }),
		}
	}
	const relationEnds = (rel) => {
		const b = editor.getBindingsFromShape(rel, REL_BINDING)
		const end = (t) => editor.getShape(b.find((x) => x.props.terminal === t)?.toId)
		return { source: end('start'), target: end('end') }
	}

	const describe = (s) => ({ id: s.id, type: s.props.elementType, layer: s.props.layer, name: s.props.name, parentId: s.parentId })

	/** Gir forelderen plass til barna (samme luft som ved resize i UI). */
	const growToFit = (parent) => {
		const kids = editor.getSortedChildIdsForParent(parent.id).map((id) => editor.getShape(id)).filter((k) => k.type === ELEMENT_SHAPE)
		const fit = fitAroundChildren({ x: 0, y: 0, w: parent.props.w, h: parent.props.h }, kids.map((k) => ({ x: k.x, y: k.y, w: k.props.w, h: k.props.h })))
		if (fit.x === 0 && fit.y === 0 && fit.w === parent.props.w && fit.h === parent.props.h) return
		// Barna ligger relativt til forelderen: flytt dem motsatt når forelderen vokser mot venstre eller opp.
		editor.run(() => {
			editor.updateShape({ id: parent.id, type: ELEMENT_SHAPE, x: parent.x + fit.x, y: parent.y + fit.y, props: { w: fit.w, h: fit.h } })
			if (fit.x || fit.y) editor.updateShapes(kids.map((k) => ({ id: k.id, type: k.type, x: k.x - fit.x, y: k.y - fit.y })))
		})
	}

	return {
		version: LIB_VERSION,

		/** Gyldige verdier: elementtyper (med junctions), relasjonstyper, lag og varianter. */
		types: () => ({
			elements: [...Object.keys(ELEMENT_TYPES), 'AndJunction', 'OrJunction', 'Note'],
			// Notater (Note) kobles med Association.
			relations: RELATION_TYPES,
			layers: LAYERS,
			accessTypes: ACCESS_TYPES,
			influenceStrengths: INFLUENCE_STRENGTHS,
		}),

		/**
		 * Lager et element. x/y er øverste venstre hjørne i sidekoordinater, eller relativt til
		 * `parent` (da nestes det med `nesting` eller første gyldige relasjon). Returnerer id.
		 */
		add(type, { x = 0, y = 0, name = '', layer, w, h, parent, nesting } = {}) {
			if (!typeDef(type)) fail(`ukjent elementtype ${type}. Se ArchiMate4.types().elements`)
			if (layer && !LAYERS.includes(layer)) fail(`ukjent lag ${layer}. Gyldige: ${LAYERS.join(', ')}`)
			const size = { ...sizeFor(type), ...(w && { w }), ...(h && { h }) }
			const id = addElement(editor, type, { x, y }, layer ?? defaultLayer(type))
			editor.updateShape({ id, type: ELEMENT_SHAPE, x, y, props: { name, w: size.w, h: size.h } })
			if (parent) {
				try {
					this.nest(parent, [id], nesting, { x, y })
				} catch (e) {
					editor.deleteShape(id)
					throw e
				}
			}
			return id
		},

		/** Legger elementer inni `parentId`. Uten `relType` velges første gyldige (direkte før utledet). */
		nest(parentId, childIds, relType, at) {
			const parent = shape(parentId)
			const kids = childIds.map((id) => shape(id))
			const choices = nestingChoicesFor(editor, parentId, childIds)
			const pick = relType ?? choices[0]?.relType
			if (!choices.some((c) => c.relType === pick)) {
				fail(`kan ikke neste ${kids.map((k) => k.props.elementType).join(', ')} i ${parent.props.elementType} med ${pick ?? '(ingen)'}. Gyldige: ${choices.map((c) => c.relType).join(', ') || 'ingen'}`)
			}
			editor.reparentShapes(kids, parentId)
			if (at) editor.updateShape({ id: kids[0].id, type: ELEMENT_SHAPE, x: at.x, y: at.y })
			setNesting(editor, childIds, pick)
			growToFit(editor.getShape(parentId))
			return pick
		},

		/** Tar elementer ut av forelderen og fjerner nesting-relasjonen. */
		unnest: (childIds) => unnest(editor, childIds),

		/** Gyldige relasjoner fra kilde til mål: [{relType, status: 'direct'|'derived'}]. */
		choices: (sourceId, targetId) => relationChoicesFor(editor, shape(sourceId), shape(targetId)),

		/** Gyldige nesting-relasjoner fra forelder til barn. */
		nestChoices: (parentId, childIds) => nestingChoicesFor(editor, parentId, childIds),

		/**
		 * Lager en relasjon hvis den er gyldig. Varianter: accessType (Access), strength
		 * (Influence), directed (Association), route: 'orthogonal' | 'straight'. name: tekst på linjen.
		 * sourceMultiplicity / targetMultiplicity: '1', '0..1', '1..*', '*' osv. Returnerer id.
		 */
		relate(sourceId, targetId, relType, options = {}) {
			const source = shape(sourceId)
			const target = shape(targetId)
			const ok = relationChoicesFor(editor, source, target).map((c) => c.relType)
			if (!ok.includes(relType)) fail(`${source.props.elementType} ${relType} ${target.props.elementType} er ikke gyldig. Gyldige: ${ok.join(', ') || 'ingen'}`)
			const props = relationProps(null, source, target, options)
			const id = createRelation(editor, source, target, relType)
			if (Object.keys(props).length) editor.updateShape({ id, type: RELATION_SHAPE, props })
			return id
		},

		/**
		 * Endrer egenskaper på en relasjon som finnes: samme valg som relate (name, accessType,
		 * strength, directed, route, sourceMultiplicity, targetMultiplicity). '' fjerner multiplicity.
		 */
		update(relationId, options = {}) {
			const rel = shape(relationId, RELATION_SHAPE)
			const { source, target } = relationEnds(rel)
			if (!source || !target) fail(`${relationId} mangler kilde eller mål`)
			const props = relationProps(rel, source, target, options)
			if (Object.keys(props).length) editor.updateShape({ id: rel.id, type: RELATION_SHAPE, props })
		},

		/** Bytter type på en relasjon, og snur den hvis `reverse`. Kaster feil hvis det blir ugyldig. */
		retype(relationId, relType, reverse = false) {
			const rel = shape(relationId, RELATION_SHAPE)
			if (!changeRelation(editor, rel, relType, reverse)) fail(`kan ikke endre ${rel.props.relType} til ${relType}${reverse ? ' snudd' : ''}`)
		},

		/** Automatisk ruting i dokumentet: uten argument leses den, med true/false settes den. */
		autoRoute(on) {
			if (on === undefined) return needRouting().isAuto()
			needRouting().setAuto(Boolean(on))
			return Boolean(on)
		},

		/** Ruter siden på nytt som én handling som kan angres. `all`: også manuelt justerte relasjoner. */
		routePage: ({ all = false } = {}) => needRouting().routePage({ all }),

		/** Elementer på gjeldende side: [{id, type, layer, name, parentId}]. */
		elements: () => editor.getCurrentPageShapes().filter((s) => s.type === ELEMENT_SHAPE).map(describe),

		/** Relasjoner på gjeldende side: [{id, relType, name, sourceId, targetId, sourceMultiplicity, targetMultiplicity}]. */
		relations: () =>
			editor
				.getCurrentPageShapes()
				.filter((s) => s.type === RELATION_SHAPE)
				.map((r) => {
					const b = editor.getBindingsFromShape(r, REL_BINDING)
					const end = (t) => b.find((x) => x.props.terminal === t)?.toId ?? null
					return {
						id: r.id, relType: r.props.relType, name: r.props.name, sourceId: end('start'), targetId: end('end'),
						sourceMultiplicity: r.props.sourceMult ?? '', targetMultiplicity: r.props.targetMult ?? '',
					}
				}),

		/** Første element med dette navnet på gjeldende side (mellomrom normalisert), eller null. */
		find(name) {
			const norm = (s) => s.replace(/\s+/g, ' ').trim()
			return this.elements().find((e) => norm(e.name) === norm(name))?.id ?? null
		},

		/** Lint av hele lerretet, samme regler som npm run lint: [{severity, code, message, shapeId, pageId}]. */
		lint: () => lintRecords(TABLE, editor.store.allRecords()),
	}
}
