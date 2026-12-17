/* Run against an independently compiled copy of the pure membership module. */
const assert = require('node:assert/strict');
const path = require('node:path');
const { getAllowedFranchiseMovieIds, getFranchiseMovieId,
  verifyFranchiseMovie, filterFranchiseMovies, isMovieFranchiseSelection,
  matchesFranchiseCollectionIdentity, getMovieFranchiseListTitle, getBrowsableMovieFranchises } = require(path.resolve(process.argv[2] || 'services/movie-franchise-eligibility.ts'));

const option = (ids, overrides = {}) => ({
  categoryId: 'movies', kind: 'franchise', providerKey: 'tmdb',
  providerMode: 'franchise', providerConfig: { allowedMovieIds: ids }, ...overrides,
});
const item = id => ({ id, title: 'Test movie' });
const catalogue = option([10, 20, 10, 30]);
assert.deepEqual(getAllowedFranchiseMovieIds(catalogue), [10, 20, 30]);
for (const bad of [undefined, null, [], {}, [0], [-1], [1.5], ['10'], [10, null], [Infinity], [Number.MAX_SAFE_INTEGER + 1]]) {
  assert.equal(getAllowedFranchiseMovieIds(option(bad)), undefined);
  assert.equal(verifyFranchiseMovie(item('movie-10'), option(bad)), 'unknown');
  assert.deepEqual(filterFranchiseMovies([item('movie-10')], option(bad)), []);
}
for (const overrides of [{ kind: 'theme' }, { categoryId: 'tv' }, { providerKey: 'other' }, { providerMode: 'discover' }, { providerConfig: {} }]) {
  assert.equal(getAllowedFranchiseMovieIds(option([10], overrides)), undefined);
}
assert.equal(getAllowedFranchiseMovieIds(), undefined);
assert.equal(getFranchiseMovieId(item('movie-10')), 10);
for (const id of ['movie-010', 'movie-0', 'movie--1', 'movie-1.5', 'movie-9007199254740992', 'movie-10 ', 'person-10', 'tv-10', '10']) {
  assert.equal(getFranchiseMovieId(item(id)), undefined);
  assert.equal(verifyFranchiseMovie(item(id), catalogue), 'no-match');
}
assert.equal(verifyFranchiseMovie(item('movie-10'), catalogue), 'match');
assert.equal(verifyFranchiseMovie(item('movie-99'), catalogue), 'no-match');
assert.equal(verifyFranchiseMovie(item('movie-10'), option([10, 99])), 'match');
assert.equal(verifyFranchiseMovie(item('movie-10'), option([99])), 'no-match');
const first = { ...item('movie-20'), imageUrl: 'example' };
assert.deepEqual(filterFranchiseMovies([first, item('movie-99'), item('movie-20'), item('movie-10')], catalogue), [first, item('movie-10')]);
const large = Array.from({ length: 60 }, (_, i) => i + 1);
assert.equal(getAllowedFranchiseMovieIds(option(large)).length, 60);
assert.equal(verifyFranchiseMovie(item('movie-60'), option(large)), 'match');
assert.equal(getFranchiseMovieId(item(`movie-${Number.MAX_SAFE_INTEGER}`)), Number.MAX_SAFE_INTEGER);
assert.equal(isMovieFranchiseSelection('movies-franchise-marvel'), true);
assert.equal(isMovieFranchiseSelection(' MOVIES-FRANCHISE-MCU '), true);
assert.equal(isMovieFranchiseSelection('other-id', catalogue), true);
assert.equal(isMovieFranchiseSelection('movies-theme-comfort'), false);
assert.equal(isMovieFranchiseSelection(undefined), false);
assert.equal(verifyFranchiseMovie(item('movie-10'), undefined), 'unknown');
assert.deepEqual(filterFranchiseMovies([item('movie-10')], undefined), []);
assert.deepEqual(filterFranchiseMovies([item('movie-10'), item('movie-20')], option([20])), [item('movie-20')]);
const marvel = option([10, 20, 30], { id: 'movies-franchise-mcu', name: 'Marvel Cinematic Universe', active: true, keywords: ['MCU'] });
const bond = option([20, 30, 40], { id: 'movies-franchise-bond', name: 'James Bond Movies', active: true, keywords: ['007'] });
const incomplete = { ...marvel, providerConfig: { allowedMovieIds: [10, 10] } };
assert.deepEqual(getBrowsableMovieFranchises([marvel, bond, incomplete, { ...bond, active: false }, { ...bond, kind: 'theme' }, { ...bond, id: 'unexpected' }]), [marvel, bond]);
assert.deepEqual(getBrowsableMovieFranchises([marvel, bond], ' MCU '), [marvel]);
assert.deepEqual(getBrowsableMovieFranchises([marvel, bond], 'bond'), [bond]);
assert.deepEqual(getBrowsableMovieFranchises([marvel, bond], 'unrelated'), []);
assert.equal(getMovieFranchiseListTitle(marvel.name), 'Top 3 Marvel Cinematic Universe Movies');
assert.equal(getMovieFranchiseListTitle(bond.name), 'Top 3 James Bond Movies');
assert.equal(matchesFranchiseCollectionIdentity(marvel.id, marvel.id.toUpperCase()), true);
assert.equal(matchesFranchiseCollectionIdentity(marvel.id, bond.id), false);
assert.equal(matchesFranchiseCollectionIdentity(marvel.id, undefined), false);
assert.equal(matchesFranchiseCollectionIdentity(undefined, marvel.id), false);
assert.equal(matchesFranchiseCollectionIdentity('movies-theme-comfort', 'movies-theme-other'), undefined);
console.log('MOVIE FRANCHISE ELIGIBILITY TESTS PASSED');
