import test from 'node:test'
import assert from 'node:assert/strict'
import { records } from '../src/records.js'
test('preserve the old record and compare dodges on a tie', () => {
  const key = 'ronin-baboy-best-v1'
  const store = new Map([[key, '{"seconds":11.4,"dodges":2}']])
  globalThis.localStorage = {
    getItem: (k) => store.get(k),
    setItem: (k, v) => store.set(k, v),
  }
  const book = records()
  assert.equal(book.best.seconds, 11.4)
  assert(!book.save(4, 3))
  assert(book.save(11.4, 3))
  assert.equal(records().best.dodges, 3)
  assert(book.save(60, 17))
  assert.equal(records().best.seconds, 60)
})
