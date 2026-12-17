// Read-only enrichment of a previously verified franchise catalogue.
// Never changes membership, identity, artwork, activation, or the database.
const assert = require('node:assert/strict');
const fs = require('node:fs');

function enrich(movie, detail) {
  const id = /^movie-([1-9][0-9]{0,8})$/.exec(movie.id);
  assert.ok(id && detail.id === Number(id[1]), 'TMDB movie ID mismatch');
  assert.ok(detail.adult === false, `${movie.id}: unexpected adult flag`);
  assert.equal(detail.title, movie.title, `${movie.id}: title changed; review required`);
  assert.equal(detail.release_date?.slice(0, 4), movie.releaseYear, `${movie.id}: release year changed; review required`);
  assert.ok(Array.isArray(detail.genres) && detail.genres.length > 0 && detail.genres.length <= 20 &&
    detail.genres.every(g => typeof g?.name === 'string' && g.name.trim().length > 0 && g.name.length <= 100),
    `${movie.id}: missing or invalid genres`);
  assert.ok(Number.isFinite(detail.vote_average) && detail.vote_average >= 0 && detail.vote_average <= 10, `${movie.id}: invalid rating`);
  return { ...movie, subtitle: movie.releaseYear,
    genres: [...new Set(detail.genres.map(g => g.name.trim()))], rating: detail.vote_average };
}

async function prepare(source, getDetails) {
  assert.ok(Array.isArray(source.franchises) && source.franchises.length > 0, 'Invalid catalogue');
  const franchises = [];
  const seenGroups = new Set();
  const cache = new Map();
  for (const group of source.franchises) {
    assert.ok(/^movies-franchise-[a-z0-9]+(-[a-z0-9]+)*$/.test(group.id) && !seenGroups.has(group.id), 'Invalid or duplicate franchise ID');
    seenGroups.add(group.id);
    assert.ok(Array.isArray(group.movies) && group.movies.length >= 3 && group.movies.length <= 500, 'Invalid membership');
    const seenMovies = new Set();
    const movies = [];
    for (const movie of group.movies) {
      assert.ok(/^movie-[1-9][0-9]{0,8}$/.test(movie.id) && !seenMovies.has(movie.id), 'Invalid or duplicate movie ID');
      seenMovies.add(movie.id);
      if (!cache.has(movie.id)) cache.set(movie.id, await getDetails(movie.id.slice(6)));
      movies.push(enrich(movie, cache.get(movie.id)));
    }
    franchises.push({ ...group, movies });
    console.log(`${group.name}: ${movies.length} movies enriched`);
  }
  return { ...source, franchises };
}

async function main() {
  if (process.argv[2] === '--self-test') {
    const movie = { id: 'movie-42', title: 'Example', releaseYear: '2000', imageUrl: 'https://image.tmdb.org/t/p/w500/example.jpg' };
    const detail = { id: 42, adult: false, title: 'Example', release_date: '2000-01-01', genres: [{name:'Adventure'}, {name:'Science Fiction'}], vote_average: 8 };
    assert.deepEqual(enrich(movie, detail), { ...movie, subtitle: '2000', genres: ['Adventure','Science Fiction'], rating: 8 });
    assert.throws(() => enrich(movie, {...detail, id: 43}), /ID mismatch/);
    assert.throws(() => enrich(movie, {...detail, title: 'Other'}), /title changed/);
    assert.throws(() => enrich(movie, {...detail, release_date: '2001-01-01'}), /release year changed/);
    assert.throws(() => enrich(movie, {...detail, genres: []}), /genres/);
    assert.throws(() => enrich(movie, {...detail, vote_average: 11}), /rating/);
    const group = {id:'movies-franchise-example', name:'Example', active:false, movies:[movie,{...movie,id:'movie-43'},{...movie,id:'movie-44'}]};
    const result = await prepare({franchises:[group]}, async id => ({...detail,id:Number(id)}));
    assert.deepEqual(result.franchises[0].movies.map(m=>m.id), group.movies.map(m=>m.id));
    assert.equal(result.franchises[0].active, false);
    console.log('FRANCHISE METADATA PREPARATION TESTS PASSED');
    return;
  }
  const [input, output] = process.argv.slice(2);
  if (!input || !output || process.argv.length !== 4 || fs.existsSync(output)) throw new Error('Pass an existing preview and a new JSON output filename');
  const key = process.env.EXPO_PUBLIC_TMDB_API_KEY;
  if (!key) throw new Error('TMDB API key not configured');
  const source = JSON.parse(fs.readFileSync(input, 'utf8'));
  const result = await prepare(source, async id => {
    const params = new URLSearchParams({api_key:key,language:'en-US'});
    let response;
    try { response = await fetch(`https://api.themoviedb.org/3/movie/${id}?${params}`, {signal:AbortSignal.timeout(15000),redirect:'error'}); }
    catch { throw new Error(`TMDB movie-${id}: network request failed`); }
    if (!response.ok) throw new Error(`TMDB movie-${id}: HTTP ${response.status}`);
    return response.json().catch(() => { throw new Error(`TMDB movie-${id}: invalid JSON`); });
  });
  fs.writeFileSync(output, JSON.stringify(result,null,2)+'\n', {flag:'wx',mode:0o600});
  console.log(`Prepared ${result.franchises.reduce((n,g)=>n+g.movies.length,0)} enriched movie records. No database writes.`);
}
main().catch(e => {console.error(e.message);process.exitCode=1;});
