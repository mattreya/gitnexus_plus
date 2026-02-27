import { downloadAndImportIndex } from '../lib/github.js';

export const githubImportCommand = async (repo: string, options: { token?: string }) => {
  console.log(`\n  GitNexus GitHub Importer\n`);
  
  const token = options.token || process.env.GITHUB_TOKEN;
  if (!token) {
    console.error('  Error: GitHub token is required. Use --token or set GITHUB_TOKEN environment variable.\n');
    process.exit(1);
  }

  try {
    console.log(`  Searching for artifacts in ${repo}...`);
    const tempDir = await downloadAndImportIndex(repo, token);

    console.log(`\n  Successfully imported ${repo}!`);
    console.log(`  Temporary index stored at: ${tempDir}`);
    console.log(`  You can now use GitNexus tools with: --repo ${repo.split('/').pop()}\n`);

  } catch (error: any) {
    console.error(`\n  Error: ${error.message}\n`);
    process.exit(1);
  }
};
