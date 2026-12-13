const { execFileSync } = require('node:child_process');

function check(label, actual, expected) {
  if (actual !== expected) {
    console.error(`FAIL: ${label} does not match expected configuration.`);
    process.exit(1);
  }

  console.log(`PASS: ${label}`);
}

check(
  'Production Supabase URL',
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  'https://nxtowcheatxouypzqkzc.supabase.co'
);

check(
  'Direct messaging release project',
  process.env.EXPO_PUBLIC_DM_RELEASE_PROJECT_REF,
  'nxtowcheatxouypzqkzc'
);

check(
  'Direct messaging enabled',
  process.env.EXPO_PUBLIC_DM_ENABLED,
  'true'
);

check(
  'Group messaging enabled',
  process.env.EXPO_PUBLIC_GROUP_DM_ENABLED,
  'true'
);

if (!process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
  console.error('FAIL: Supabase publishable key is missing.');
  process.exit(1);
}

console.log('PASS: Supabase publishable key present');

const config = JSON.parse(
  execFileSync(
    'npx',
    ['expo', 'config', '--type', 'public', '--json'],
    { encoding: 'utf8' }
  )
);

check(
  'Application name',
  config.name,
  'Top 3'
);

check(
  'EAS project ID',
  config.extra?.eas?.projectId,
  '2f351cfa-5f52-43cb-be1e-956449a676f5'
);

check(
  'EAS updates URL',
  config.updates?.url,
  'https://u.expo.dev/2f351cfa-5f52-43cb-be1e-956449a676f5'
);

check(
  'iOS bundle identifier',
  config.ios?.bundleIdentifier,
  'com.jeremylinskillsteam.top3'
);

check(
  'Android package identifier',
  config.android?.package,
  'com.top3taste.top3'
);

check(
  'Runtime version policy',
  config.runtimeVersion?.policy,
  'appVersion'
);

console.log(`Application version: ${config.version}`);
console.log('Production environment validation passed.');
console.log('No deployment performed.');
