import { ArchimateElementUtil } from './elementShape.js'
import { ArchimateRelationUtil, ArchimateRelBindingUtil } from './relationShape.js'

export default function ({ config }) {
	config.shapeUtils.push(ArchimateElementUtil, ArchimateRelationUtil)
	config.bindingUtils.push(ArchimateRelBindingUtil)
	return config
}
