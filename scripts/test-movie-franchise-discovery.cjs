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
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }, fileName: filename,
  });
  mod._compile(output.outputText, filename);
};
const { getDiscoveryFranchiseId, getDiscoveryTopicKey, matchesDiscoveryFranchise, getDiscoveryFranchiseParams } = require('../services/movie-franchise-discovery.ts');
const { getTrendingTopics, getTrendingThemes } = require('../services/trending-service.ts');
const id = 'movies-franchise-star-wars';
const franchise = { category: 'movies', topic: 'Star Wars', type: 'Franchise', collectionOptionId: id };
const legacy = { category: 'movies', topic: 'Star Wars' };
const theme = { ...legacy, collectionOptionId: 'movies-theme-star-wars', themeId: 'star-wars' };
const other = { ...franchise, collectionOptionId: 'movies-franchise-other' };
assert.equal(getDiscoveryFranchiseId(franchise), id);
assert.equal(getDiscoveryFranchiseId({ ...franchise, category: 'tv' }), undefined);
assert.notEqual(getDiscoveryTopicKey(franchise, franchise.topic), getDiscoveryTopicKey(legacy, legacy.topic));
assert.notEqual(getDiscoveryTopicKey(franchise, franchise.topic), getDiscoveryTopicKey(other, other.topic));
assert.equal(getDiscoveryTopicKey(legacy, 'STAR WARS'), 'movies:star wars');
assert.equal(matchesDiscoveryFranchise(franchise, id), true);
assert.equal(matchesDiscoveryFranchise(other, id), false);
assert.equal(matchesDiscoveryFranchise(theme, id), false);
assert.equal(matchesDiscoveryFranchise(legacy, id), false);
assert.equal(matchesDiscoveryFranchise(franchise), false);
assert.equal(matchesDiscoveryFranchise(theme), true);
assert.deepEqual(getDiscoveryFranchiseParams(franchise), { collectionOptionId: id, type: 'Franchise', collectionScope: 'specific' });
assert.deepEqual(getDiscoveryFranchiseParams(legacy), {});
const posts = [franchise, franchise, other, legacy, theme].map((collection, i) => ({ collection, authorId: `user-${i}`, publishedAt: new Date().toISOString() }));
const topics = getTrendingTopics(posts, 10);
assert.equal(topics.length, 3);
assert.equal(topics.find(topic => topic.collectionOptionId === id).listCount, 2);
assert.equal(topics.find(topic => !topic.collectionOptionId).listCount, 1);
assert.equal(topics.find(topic => topic.collectionOptionId === other.collectionOptionId).listCount, 1);
assert.equal(getTrendingThemes(posts, [{ id, slug: 'star-wars', categoryId: 'movies', kind: 'franchise', active: true, trendingEnabled: true }]).length, 0);
console.log('MOVIE FRANCHISE DISCOVERY TESTS PASSED');
