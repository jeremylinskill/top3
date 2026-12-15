const assert = require('node:assert/strict');
const path = require('node:path');
const { searchFranchiseCatalogue } = require(path.resolve(process.argv[2] || 'services/movie-franchise-catalogue.ts'));
const movies = [
  { id: 'movie-1', title: 'Spider-Man: No Way Home', releaseYear: '2021' },
  { id: 'movie-2', title: 'Spider-Man', releaseYear: '2002' },
  { id: 'movie-3', title: 'Logan', releaseYear: '2017' },
  { id: 'movie-4', title: 'Amélie' },
];
const ids = query => searchFranchiseCatalogue(movies, query).map(item => item.id);
assert.deepEqual(ids('spider man'), ['movie-2', 'movie-1']);
assert.deepEqual(ids('spid home'), ['movie-1']);
assert.deepEqual(ids('spider 2002'), ['movie-2']);
assert.deepEqual(ids('amelie'), ['movie-4']);
assert.deepEqual(ids('star wars'), []);
assert.deepEqual(ids(' '), []);
const large = Array.from({ length: 60 }, (_, i) => ({ title: `Movie ${i+1}` }));
assert.equal(searchFranchiseCatalogue(large, 'movie').length, 60);
assert.deepEqual(searchFranchiseCatalogue(large, 'movie 60'), [large[59]]);
console.log('MOVIE FRANCHISE CATALOGUE TESTS PASSED');
