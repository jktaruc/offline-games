import assert from 'node:assert/strict';
import * as original from '../../through-wild-eyes-v3/js/save.js';
import * as edition from '../../through-wild-eyes-definitive/js/save.js';

globalThis.localStorage = {
  getItem(key) {
    return this[key];
  },
  setItem(key, value) {
    this[key] = value;
  },
};
const v3 = original.loadSave();
original.speciesRecord(v3, 'duck').stats.feeds = 29;
original.writeSave(v3);
await edition.importSave(new File([JSON.stringify(v3)], 'v3.json'));
const copy = edition.loadSave();
assert.equal(copy.species.duck.stats.feeds, 29);
copy.species.duck.stats.feeds++;
edition.writeSave(copy);
assert.equal(original.loadSave().species.duck.stats.feeds, 29);
await assert.rejects(edition.importSave(new File(['{}'], 'invalid.json')));
assert.equal(edition.loadSave().species.duck.stats.feeds, 30);
console.log('V3 import, isolation and invalid import passed');
