// Read-only TMDB catalogue preparation. No Supabase client, writes or activation.
// Membership is curated; TMDB supplies identity and display metadata, not membership.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const cutoff = '2026-12-15';
const groups = [
  { id: 'movies-franchise-marvel-cinematic-universe', name: 'Marvel Cinematic Universe', description: 'Rank the theatrical feature films of the MCU.', films: [
    [2008,'Iron Man'], [2008,'The Incredible Hulk'], [2010,'Iron Man 2'], [2011,'Thor'], [2011,'Captain America: The First Avenger'], [2012,'The Avengers', "Marvel's The Avengers", 'Avengers Assemble'], [2013,'Iron Man 3'], [2013,'Thor: The Dark World'], [2014,'Captain America: The Winter Soldier'], [2014,'Guardians of the Galaxy'], [2015,'Avengers: Age of Ultron'], [2015,'Ant-Man'], [2016,'Captain America: Civil War'], [2016,'Doctor Strange'], [2017,'Guardians of the Galaxy Vol. 2'], [2017,'Spider-Man: Homecoming'], [2017,'Thor: Ragnarok'], [2018,'Black Panther'], [2018,'Avengers: Infinity War'], [2018,'Ant-Man and the Wasp'], [2019,'Captain Marvel'], [2019,'Avengers: Endgame'], [2019,'Spider-Man: Far From Home'], [2021,'Black Widow'], [2021,'Shang-Chi and the Legend of the Ten Rings'], [2021,'Eternals'], [2021,'Spider-Man: No Way Home'], [2022,'Doctor Strange in the Multiverse of Madness'], [2022,'Thor: Love and Thunder'], [2022,'Black Panther: Wakanda Forever'], [2023,'Ant-Man and the Wasp: Quantumania'], [2023,'Guardians of the Galaxy Vol. 3'], [2023,'The Marvels'], [2024,'Deadpool & Wolverine'], [2025,'Captain America: Brave New World'], [2025,'Thunderbolts*','Thunderbolts','The New Avengers'], [2025,'The Fantastic 4: First Steps'], [2026,'Spider-Man: Brand New Day'],
  ] },
  { id: 'movies-franchise-star-wars', name: 'Star Wars', description: 'Rank the theatrical Star Wars features, including the animated Clone Wars film.', films: [
    [1977,'Star Wars','Star Wars: A New Hope','Star Wars: Episode IV - A New Hope'], [1980,'The Empire Strikes Back','Star Wars: Episode V - The Empire Strikes Back'], [1983,'Return of the Jedi','Star Wars: Episode VI - Return of the Jedi'], [1999,'Star Wars: Episode I - The Phantom Menace','Star Wars: The Phantom Menace'], [2002,'Star Wars: Episode II - Attack of the Clones','Star Wars: Attack of the Clones'], [2005,'Star Wars: Episode III - Revenge of the Sith','Star Wars: Revenge of the Sith'], [2008,'Star Wars: The Clone Wars'], [2015,'Star Wars: The Force Awakens'], [2016,'Rogue One: A Star Wars Story'], [2017,'Star Wars: The Last Jedi'], [2018,'Solo: A Star Wars Story'], [2019,'Star Wars: The Rise of Skywalker'], [2026,'Star Wars: The Mandalorian and Grogu','The Mandalorian and Grogu'],
  ] },
  { id: 'movies-franchise-james-bond', name: 'James Bond', description: 'Rank the 25 official Eon James Bond films, from Dr. No to No Time to Die.', films: [
    [1962,'Dr. No'], [1963,'From Russia with Love'], [1964,'Goldfinger'], [1965,'Thunderball'], [1967,'You Only Live Twice'], [1969,"On Her Majesty's Secret Service"], [1971,'Diamonds Are Forever'], [1973,'Live and Let Die'], [1974,'The Man with the Golden Gun'], [1977,'The Spy Who Loved Me'], [1979,'Moonraker'], [1981,'For Your Eyes Only'], [1983,'Octopussy'], [1985,'A View to a Kill'], [1987,'The Living Daylights'], [1989,'Licence to Kill','License to Kill'], [1995,'GoldenEye'], [1997,'Tomorrow Never Dies'], [1999,'The World Is Not Enough'], [2002,'Die Another Day'], [2006,'Casino Royale'], [2008,'Quantum of Solace'], [2012,'Skyfall'], [2015,'Spectre'], [2021,'No Time to Die'],
  ] },
];
const normalize = text => String(text ?? '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');
function verifiedMatch(film, results) {
  const [year, title, ...aliases] = film;
  const titles = new Set([title, ...aliases].map(normalize));
  const matches = new Map();
  for (const m of results) {
    if (Number.isSafeInteger(m.id) && m.id > 0 && m.id <= 999999999 && m.adult === false &&
        typeof m.release_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.release_date) &&
        m.release_date.startsWith(`${year}-`) && m.release_date <= cutoff &&
        typeof m.title === 'string' && m.title.trim().length > 0 && m.title.length <= 180 &&
        (titles.has(normalize(m.title)) || titles.has(normalize(m.original_title)))) matches.set(m.id, m);
  }
  if (matches.size !== 1) throw new Error(`${title} (${year}): ${matches.size} exact TMDB matches; manual review required`);
  const m = [...matches.values()][0];
  return { id: `movie-${m.id}`, title: m.title, releaseYear: String(year),
    ...(typeof m.poster_path === 'string' && /^\/[A-Za-z0-9_.-]+$/.test(m.poster_path) ? { imageUrl: `https://image.tmdb.org/t/p/w500${m.poster_path}` } : {}) };
}
async function buildCatalogue(search) {
  const definitions = [];
  for (const {films, ...group} of groups) {
    const movies = [];
    for (const film of films) movies.push(verifiedMatch(film, await search(film)));
    assert.equal(new Set(movies.map(m => m.id)).size, movies.length, `${group.name}: duplicate IDs`);
    definitions.push({...group, active: false, version: null, movies});
    console.error(`${group.name}: ${movies.length} movies verified`);
  }
  return definitions;
}
async function main() {
  if (process.argv[2] === '--self-test') {
    const movie = {id: 42, title: 'Casino Royale', adult:false, release_date:'2006-11-14', poster_path:'/abc.jpg'};
    assert.equal(verifiedMatch([2006,'Casino Royale'], [movie, {...movie,id:43,release_date:'1967-01-01'}]).id, 'movie-42');
    assert.throws(() => verifiedMatch([2006,'Casino Royale'], [movie,{...movie,id:43}]), /2 exact/);
    assert.throws(() => verifiedMatch([2006,'Casino Royale'], [{...movie,adult:true}]), /0 exact/);
    assert.throws(() => verifiedMatch([2026,'Example'], [{...movie,title:'Example',release_date:'2026-12-18'}]), /0 exact/);
    assert.equal(verifiedMatch([1977,'Star Wars','A New Hope'], [{...movie,title:'A New Hope',release_date:'1977-05-25'}]).releaseYear,'1977');
    let id = 0;
    const mock = await buildCatalogue(async ([year,title]) => [{id:++id,title,adult:false,release_date:`${year}-01-01`}]);
    assert.deepEqual(mock.map(x=>x.movies.length), [38,13,25]);
    assert.ok(mock.every(x=>!x.active && x.version===null));
    console.log('FRANCHISE CATALOGUE PREPARATION TESTS PASSED');
    return;
  }
  const output = process.argv[2];
  if (!output || process.argv.length !== 3) throw new Error('Pass a new local JSON output filename or --self-test');
  if (fs.existsSync(output)) throw new Error('Output already exists; choose a new filename');
  const key = process.env.EXPO_PUBLIC_TMDB_API_KEY;
  if (!key) throw new Error('TMDB API key not configured');
  const search = async ([year, title, ...aliases]) => {
    const results = [];
    for (const query of [title, ...aliases]) {
      let pages = 1;
      for (let page=1; page<=pages; page++) {
        const params = new URLSearchParams({api_key:key, query, year:String(year), include_adult:'false', language:'en-US', page:String(page)});
        let response;
        try { response = await fetch(`https://api.themoviedb.org/3/search/movie?${params}`, {signal:AbortSignal.timeout(15000), redirect:'error'}); }
        catch { throw new Error(`TMDB network request failed for ${title} (${year})`); }
        if (!response.ok) throw new Error(`TMDB HTTP ${response.status} for ${title} (${year})`);
        const data = await response.json().catch(()=>{throw new Error(`Invalid TMDB JSON for ${title} (${year})`);});
        if (!Array.isArray(data.results) || !Number.isInteger(data.total_pages) || data.total_pages > 10 || data.total_pages < 0) throw new Error(`Unexpected TMDB response for ${title} (${year}); manual review required`);
        pages = data.total_pages;
        results.push(...data.results);
      }
    }
    return results;
  };
  const definitions = await buildCatalogue(search);
  fs.writeFileSync(output, JSON.stringify({asOf:cutoff, franchises:definitions}, null, 2)+'\n', {flag:'wx',mode:0o600});
  console.log(`Prepared ${definitions.length} inactive franchises (${definitions.reduce((n,d)=>n+d.movies.length,0)} movies). No database writes.`);
}
main().catch(e=>{console.error(e instanceof Error ? e.message : 'Catalogue preparation failed'); process.exitCode=1;});
