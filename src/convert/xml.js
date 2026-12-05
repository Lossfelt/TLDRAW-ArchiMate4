// Minimal XML-leser og -skriver uten avhengigheter. Dekker det Exchange Format og
// draw.io bruker: elementer, attributter, tekst, CDATA, kommentarer og standard-entiteter.
// Ikke DTD-er eller egendefinerte entiteter.

const ENTITIES = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }

export function decode(s) {
	return s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => {
		if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10))
		return ENTITIES[e] ?? m
	})
}

export const escape = (s) =>
	String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/**
 * Leser XML til et tre: { name, attrs, children, text }. `name` er uten prefiks
 * (lokalt navn); attributtene beholder navnet som det står (f.eks. 'xsi:type').
 */
export function parseXml(src) {
	const root = { name: '#root', attrs: {}, children: [], text: '' }
	const stack = [root]
	const re = /<!--[\s\S]*?-->|<!\[CDATA\[([\s\S]*?)\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<\/([^\s>]+)\s*>|<([^\s/>]+)((?:\s+[^\s=]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g
	let m
	while ((m = re.exec(src))) {
		const top = stack.at(-1)
		if (m[1] !== undefined) top.text += m[1]
		else if (m[2]) {
			const name = local(m[2])
			if (top.name !== name) throw new Error(`Ugyldig XML: </${m[2]}> lukker <${top.name}>`)
			stack.pop()
		} else if (m[3]) {
			const node = { name: local(m[3]), attrs: attrs(m[4]), children: [], text: '' }
			top.children.push(node)
			if (!m[5]) stack.push(node)
		} else if (m[6]) top.text += decode(m[6])
	}
	if (stack.length > 1) throw new Error(`Ugyldig XML: <${stack.at(-1).name}> er ikke lukket`)
	const doc = root.children[0]
	if (!doc) throw new Error('Tom XML')
	return doc
}

const local = (name) => name.slice(name.indexOf(':') + 1)

function attrs(s) {
	const out = {}
	for (const m of s.matchAll(/([^\s=]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) out[m[1]] = decode(m[2] ?? m[3])
	return out
}

/** Barn med gitt lokalt navn. */
export const kids = (node, name) => node?.children.filter((c) => c.name === name) ?? []
export const kid = (node, name) => kids(node, name)[0]

/** Attributt uavhengig av prefiks, f.eks. attr(n, 'type') finner 'xsi:type'. */
export function attr(node, name) {
	if (name in node.attrs) return node.attrs[name]
	const key = Object.keys(node.attrs).find((k) => local(k) === name && k.includes(':'))
	return key === undefined ? undefined : node.attrs[key]
}
