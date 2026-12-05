import { test } from 'node:test'
import assert from 'node:assert/strict'
import { addDelta, rigidShifts, shiftPoints } from '../src/board/model/rigid.js'

const rels = [
	{ id: 'ab', sourceId: 'a', targetId: 'b' },
	{ id: 'ac', sourceId: 'a', targetId: 'c' },
]

test('relasjon flyttes i sin helhet bare når begge endene er flyttet like langt', () => {
	const d = new Map()
	addDelta(d, 'a', { dx: 10, dy: 5 })
	addDelta(d, 'b', { dx: 10, dy: 5 })
	addDelta(d, 'c', { dx: 3, dy: 0 })
	assert.deepEqual([...rigidShifts(d, rels)], [['ab', { dx: 10, dy: 5 }]])
})

test('forflytninger summeres over flere operasjoner, og resize gjør det ugyldig', () => {
	const d = new Map()
	addDelta(d, 'a', { dx: 4, dy: 0 })
	addDelta(d, 'a', { dx: 6, dy: 2 })
	addDelta(d, 'b', { dx: 10, dy: 2 })
	assert.deepEqual(rigidShifts(d, rels).get('ab'), { dx: 10, dy: 2 })
	addDelta(d, 'b', null)
	assert.equal(rigidShifts(d, rels).size, 0)
})

test('ingen forflytning og bare én ende gir ingen helflytting', () => {
	const d = new Map([['a', { dx: 0, dy: 0 }], ['b', { dx: 0, dy: 0 }]])
	assert.equal(rigidShifts(d, rels).size, 0)
	assert.equal(rigidShifts(new Map([['a', { dx: 5, dy: 5 }]]), rels).size, 0)
	assert.deepEqual(shiftPoints([{ x: 1, y: 2 }], { dx: 3, dy: 4 }), [{ x: 4, y: 6 }])
})
