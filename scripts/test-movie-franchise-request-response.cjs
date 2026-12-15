const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const originalResolve = Module._resolveFilename;
Module._resolveFilename = function (request, ...args) {
  return originalResolve.call(this, request.startsWith('@/') ? path.join(root, request.slice(2)) : request, ...args);
};
require.extensions['.ts'] = function (mod, filename) {
  const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: filename,
  });
  mod._compile(output.outputText, filename);
};
const { matchesTop3RequestListIdentity: matches } = require('../services/top3-request-list-identity.ts');
const { getMovieFranchiseListTitle } = require('../services/movie-franchise-eligibility.ts');
const { getTop3RequestNotificationTitle: title, getTop3RequestPushBody } = require('../supabase/functions/_shared/top3-request-notification-copy.ts');
const mcu = { category: 'movies', collectionOptionId: 'movies-franchise-mcu', type: 'Franchise', topic: 'Marvel Cinematic Universe' };
assert.equal(matches(mcu, mcu), true);
assert.equal(matches({ ...mcu, topic: 'Renamed' }, mcu), true);
assert.equal(matches({ ...mcu, category: 'tv' }, mcu), false);
assert.equal(matches({ ...mcu, collectionOptionId: 'movies-franchise-bond' }, mcu), false);
const legacy = { ...mcu, collectionOptionId: undefined };
assert.equal(matches(legacy, mcu), false);
assert.equal(matches(mcu, legacy), false);
const theme = { ...mcu, collectionOptionId: 'movies-theme-mcu', type: undefined };
assert.equal(matches(theme, mcu), false);
assert.equal(matches(mcu, theme), false);
assert.equal(matches(theme, theme), true);
assert.equal(matches({ category: 'movies', topic: 'Action' }, { category: 'movies', topic: 'action' }), true);
assert.equal(matches({ category: 'movies', topic: 'Comedy' }, { category: 'movies', topic: 'Action' }), false);
for (const name of ['Marvel Cinematic Universe', 'Star Wars', 'James Bond Movies']) {
  const actual = title({ categoryId: 'movies', destinationKind: 'franchise', topicLabel: name });
  assert.equal(actual, getMovieFranchiseListTitle(name));
  assert.equal(getTop3RequestPushBody('Alex', actual), `Alex wants to know your ${actual}. Tap to create yours.`);
}
assert.equal(title({ categoryId: 'tv', destinationKind: 'franchise', topicLabel: 'Star Wars' }), null);
assert.equal(title({ categoryId: 'movies', destinationKind: 'franchise', topicLabel: null }), null);
assert.equal(title({ categoryId: 'movies', destinationKind: 'overall', topicLabel: 'Movies' }), 'Top 3 Movies');
assert.equal(title({ categoryId: 'movies', destinationKind: 'genre', topicLabel: 'Action' }), 'Top 3 Movies • Action');
assert.equal(title({ categoryId: 'movies', destinationKind: 'type', topicLabel: 'Actors' }), 'Top 3 All Actors');
assert.equal(title({ categoryId: 'movies', destinationKind: 'theme', topicLabel: 'Road Trips' }), 'Top 3 Road Trips');
console.log('MOVIE FRANCHISE REQUEST RESPONSE TESTS PASSED');
