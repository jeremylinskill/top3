const { execFileSync } = require('node:child_process');

function fail(message) {
  console.error(`FAIL: ${message}`);
  process.exit(1);
}

function check(label, condition) {
  if (!condition) fail(label);
  console.log(`PASS: ${label}`);
}

function run(command, args) {
  return execFileSync(command, args, {
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe']
  }).trim();
}

function readJson(args) {
  const output = run('eas', args);

  // Some EAS CLI versions print a heading before the JSON.
  const start = output.indexOf('{');
  const end = output.lastIndexOf('}');

  if (start < 0 || end < start) {
    fail('EAS did not return valid JSON.');
  }

  return JSON.parse(output.slice(start, end + 1));
}

const [baselineTag, expectedGroup, expectedRuntime] =
  process.argv.slice(2);

if (!baselineTag || !expectedGroup || !expectedRuntime) {
  fail('Supply baseline tag, update group and runtime version.');
}

const baselineCommit = run('git', [
  'rev-parse',
  `refs/tags/${baselineTag}^{commit}`
]);

const channel = readJson([
  'channel:view',
  'production',
  '--json'
]).currentPage;

check('Production channel name',
  channel?.name === 'production');

check('Production channel is not paused',
  channel.isPaused === false);

check('Production channel ID',
  channel.id === '01a199e2-232f-7af0-9ca8-477dd1817bac');

const mapping = JSON.parse(channel.branchMapping);
const branchId = '01a199e2-229e-7698-8761-52172f384254';

check('Exclusive Production branch mapping',
  mapping.data?.length === 1 &&
  mapping.data[0].branchId === branchId &&
  mapping.data[0].branchMappingLogic === 'true');

check('Single Production update branch',
  channel.updateBranches?.length === 1);

const branch = channel.updateBranches[0];

check('Production update branch identity',
  branch.name === 'production' &&
  branch.id === branchId);

const updates = branch.updateGroups?.[0] || [];

check('Both mobile platforms present',
  updates.length === 2 &&
  updates.some(update => update.platform === 'ios') &&
  updates.some(update => update.platform === 'android'));

for (const update of updates) {
  const platform = update.platform;

  check(`${platform}: approved update group`,
    update.group === expectedGroup);

  check(`${platform}: approved runtime`,
    update.runtime?.version === expectedRuntime);

  check(`${platform}: deployed commit matches baseline`,
    update.gitCommitHash === baselineCommit);

  check(`${platform}: clean deployed working tree`,
    update.isGitWorkingTreeDirty === false);

  check(`${platform}: Production environment`,
    update.environment === 'production');

  check(`${platform}: not a rollback to embedded`,
    update.isRollBackToEmbedded === false);
}

console.log('');
console.log('Production EAS baseline validation passed.');
console.log('No deployment performed.');
