import { test } from 'node:test'
import assert from 'node:assert/strict'
import { drawAssignments } from '../src/lib/draw.js'

const ids = ['ana', 'luis', 'marta', 'pepe', 'juan', 'eva']

test('nadie se regala a sí mismo y todos reciben exactamente un regalo', () => {
  for (let k = 0; k < 500; k++) {
    const r = drawAssignments(ids)
    assert.equal(Object.keys(r).length, ids.length)
    assert.equal(new Set(Object.values(r)).size, ids.length)
    for (const g of ids) assert.notEqual(r[g], g)
  }
})

test('respeta las exclusiones', () => {
  const ex = [
    { giver: 'ana', receiver: 'luis' }, { giver: 'luis', receiver: 'ana' },
    { giver: 'marta', receiver: 'pepe' }, { giver: 'pepe', receiver: 'marta' },
    { giver: 'juan', receiver: 'eva' },
  ]
  for (let k = 0; k < 500; k++) {
    const r = drawAssignments(ids, ex)
    for (const e of ex) assert.notEqual(r[e.giver], e.receiver)
  }
})

test('devuelve null si es imposible', () => {
  const ex = [{ giver: 'a', receiver: 'b' }, { giver: 'b', receiver: 'a' }]
  assert.equal(drawAssignments(['a', 'b', 'c'], ex), null)
})

test('exige al menos 3 participantes', () => {
  assert.throws(() => drawAssignments(['a', 'b']))
})
