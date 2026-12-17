// Test the real resolver and its TypeScript dependencies without starting Expo.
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
const { resolveNotificationCollection: resolve } = require('../utils/resolve-notification-collection.ts');
const { destinationFromCollectionOption } = require('../types/notification-destination.ts');
const base = { id: 'movies-franchise-mcu', slug: 'mcu', categoryId: 'movies', kind: 'franchise',
  name: 'Marvel Cinematic Universe', keywords: [], searchHints: [], featured: false,
  trendingEnabled: false, active: true, displayOrder: 0, providerKey: 'tmdb',
  providerMode: 'franchise', providerConfig: { allowedMovieIds: [1, 2, 3] } };
const destination = destinationFromCollectionOption(base);
assert.deepEqual(resolve(destination, [base]), {
  category: 'movies', type: 'Franchise', topic: base.name, collectionOptionId: base.id,
  title: 'Top 3 Marvel Cinematic Universe Movies',
});
assert.equal(resolve(destination, []), null);
for (const overrides of [
  { active: false }, { kind: 'theme' }, { categoryId: 'tv' },
  { providerKey: 'other' }, { providerMode: 'discover' },
  { providerConfig: { allowedMovieIds: [1, 2] } },
  { providerConfig: { allowedMovieIds: [1, 1, 2] } },
  { providerConfig: { allowedMovieIds: [1, 2, '3'] } },
]) assert.equal(resolve(destination, [{ ...base, ...overrides }]), null);
const wrongId = { ...base, id: 'movies-theme-mcu' };
assert.equal(resolve(destinationFromCollectionOption(wrongId), [wrongId]), null);
const wrongCategory = { ...base, categoryId: 'tv' };
assert.equal(resolve(destinationFromCollectionOption(wrongCategory), [wrongCategory]), null);
const bond = { ...base, id: 'movies-franchise-bond', name: 'James Bond Movies' };
assert.equal(resolve(destinationFromCollectionOption(bond), [bond]).title, 'Top 3 James Bond Movies');
assert.equal(resolve({ categoryId: 'movies', kind: 'overall' }, [base]).category, 'movies');
assert.equal(resolve({ categoryId: 'podcasts', kind: 'overall' }, []), null);
assert.equal(resolve({ categoryId: 'podcasts', kind: 'overall' }, [], { includePodcasts: true }).category, 'podcasts');
const theme = { ...base, id: 'movies-theme-comedy', kind: 'theme', slug: 'comedy', name: 'Comedy' };
const themeInput = resolve(destinationFromCollectionOption(theme), [theme]);
assert.equal(themeInput.themeId, 'comedy');
assert.equal(themeInput.collectionOptionId, theme.id);
assert.equal(themeInput.type, undefined);
const type = { ...theme, id: 'movies-type-example', kind: 'type' };
assert.equal(resolve(destinationFromCollectionOption(type), [type]).type, type.name);
console.log('MOVIE FRANCHISE NOTIFICATION ROUTING TESTS PASSED');

const { parseCampaignDestination, resolveDestinationOption } = require('../types/notification-destination.ts');
const { buildNotificationCopy } = require('../utils/build-notification-copy.ts');
const { isAvailableFranchiseCampaignOption } = require('../supabase/functions/_shared/franchise-campaign-destination.ts');
assert.deepEqual(parseCampaignDestination(destination), destination);
assert.deepEqual(parseCampaignDestination({categoryId:'movies',kind:'overall',optionId:null}), {categoryId:'movies',kind:'overall'});
assert.equal(parseCampaignDestination({...destination,categoryId:'tv'}), null);
assert.equal(parseCampaignDestination({...destination,optionId:'movies-theme-mcu'}), null);
assert.equal(parseCampaignDestination({...destination,optionId:null}), null);
assert.equal(parseCampaignDestination({...destination,kind:'unknown'}), null);
assert.equal(resolveDestinationOption(destination,[{...base,active:false}]),null);
assert.equal(resolveDestinationOption(destination,[{...base,providerConfig:{allowedMovieIds:[1,1,2]}}]),null);
assert.deepEqual(buildNotificationCopy(destination,[base]), {
  title:'What are your Top 3 Marvel Cinematic Universe Movies?',
  message:'Rank your three favourite Marvel Cinematic Universe Movies and see who shares your taste!',
});
assert.equal(buildNotificationCopy(destination,[{...base,active:false}]),null);
assert.equal(buildNotificationCopy(destination,[{...base,providerConfig:{allowedMovieIds:[1,2]}}]),null);
const row={id:base.id,category_id:'movies',kind:'franchise',active:true,provider_key:'tmdb',provider_mode:'franchise',provider_config:{allowedMovieIds:[1,2,3]}};
assert.equal(isAvailableFranchiseCampaignOption(row),true);
for (const overrides of [{active:false},{category_id:'tv'},{kind:'theme'},{id:'movies-theme-mcu'},{provider_key:'other'},{provider_mode:'discover'},{provider_config:{allowedMovieIds:[1,1,2]}},{provider_config:{allowedMovieIds:[1,2,'3']}},{provider_config:null}]) {
  assert.equal(isAvailableFranchiseCampaignOption({...row,...overrides}),false);
}
assert.equal(isAvailableFranchiseCampaignOption(null),false);
console.log('PHASE 2 CAMPAIGN DESTINATION AND COPY TESTS PASSED');
