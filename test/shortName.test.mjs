import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shortName, shapeLabel } from '../src/board/model/elements.js'

test('shortName beholder korte navn', () => {
	assert.equal(shortName('Masterdata for alle influensa'), 'Masterdata for alle influensa')
	assert.equal(shortName(''), '')
})

test('shortName bruker første linje eller første korte setning', () => {
	assert.equal(shortName('Kort\nlinje to'), 'Kort')
	assert.equal(shortName('Masterdata. Brukes til mye'), 'Masterdata')
})

test('shortName avkorter lange navn ved ordskille', () => {
	const s = shortName('Hvis metode brukt er den som gir både influensa-resultat og para-influensa-resultat')
	assert.equal(s, 'Hvis metode brukt er den som gir både…')
	assert.ok(s.length <= 41)
})

test('shapeLabel faller tilbake til typen', () => {
	assert.equal(shapeLabel({ props: { name: '', elementType: 'Role' } }), 'Role')
})
