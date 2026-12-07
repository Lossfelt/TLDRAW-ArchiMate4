// Board-config for tldraw Desktop: registrerer ArchiMate-shapes, binding, verktøy og palett.
import { createElement as h, Fragment } from 'react'
import { ArchimateElementUtil } from './shapes/elementShape.js'
import { ArchimateRelationUtil, ArchimateRelBindingUtil } from './shapes/relationShape.js'
import { ArchimateRelationTool } from './tools/relationTool.js'
import { Palette } from './ui/palette.js'
import { Connector } from './ui/connector.js'
import { SegmentHandles } from './ui/segmentHandles.js'
import { RelationPanel } from './ui/relationPanel.js'
import { ElementPanel } from './ui/elementPanel.js'
import { NestingWatcher } from './ui/nesting.js'
import { RoutingPanel } from './ui/routingPanel.js'
import { NameHandle } from './ui/nameHandle.js'

export default function ({ config }) {
	config.shapeUtils.push(ArchimateElementUtil, ArchimateRelationUtil)
	config.bindingUtils.push(ArchimateRelBindingUtil)
	config.tools.push(ArchimateRelationTool)

	// Behold appens egen InFrontOfTheCanvas hvis den finnes.
	const Prev = config.components?.InFrontOfTheCanvas
	config.components = {
		...config.components,
		InFrontOfTheCanvas: () => h(Fragment, null, Prev ? h(Prev) : null, h(SegmentHandles), h(NameHandle), h(RelationPanel), h(ElementPanel), h(NestingWatcher), h(Connector), h(Palette), h(RoutingPanel)),
	}
	return config
}
