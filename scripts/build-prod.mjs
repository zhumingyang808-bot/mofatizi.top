import { execSync } from 'node:child_process';

console.log('Building production candidate (PUBLIC_INDEXABLE=true)...');
execSync('npx astro build', {
  stdio: 'inherit',
  env: { ...process.env, PUBLIC_INDEXABLE: 'true' },
});

console.log('Generating Pagefind search index in dist-prod/pagefind...');
execSync('npx pagefind --site dist-prod', {
  stdio: 'inherit',
});
console.log('Production candidate build complete.');
