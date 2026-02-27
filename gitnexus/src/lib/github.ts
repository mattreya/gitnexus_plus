import path from 'path';
import fs from 'fs/promises';
import { execSync } from 'child_process';
import os from 'os';
import { registerRepo } from '../storage/repo-manager.js';

export async function downloadAndImportIndex(repo: string, token: string): Promise<string> {
  const [owner, repoName] = repo.split('/');
  if (!owner || !repoName) {
    throw new Error('Invalid repo format. Use owner/repo');
  }

  const artifactsResponse = await fetch(`https://api.github.com/repos/${repo}/actions/artifacts`, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    }
  });

  if (!artifactsResponse.ok) {
    throw new Error(`GitHub API returned ${artifactsResponse.status}: ${artifactsResponse.statusText}`);
  }

  const data = await artifactsResponse.json() as any;
  const artifact = data.artifacts.find((a: any) => a.name === 'gitnexus-index');

  if (!artifact) {
    throw new Error('No "gitnexus-index" artifact found. Make sure the GitHub Action has run.');
  }

  const downloadResponse = await fetch(artifact.archive_download_url, {
    headers: {
      'Authorization': `Bearer ${token}`,
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28'
    }
  });

  if (!downloadResponse.ok) {
    throw new Error(`Failed to download artifact: ${downloadResponse.statusText}`);
  }

  const buffer = await downloadResponse.arrayBuffer();
  const tempDir = path.join(os.tmpdir(), `gitnexus-${repoName}-${Date.now()}`);
  await fs.mkdir(tempDir, { recursive: true });
  
  const zipPath = path.join(tempDir, 'index.zip');
  await fs.writeFile(zipPath, Buffer.from(buffer));

  // Use native unzip
  try {
    execSync(`unzip -o ${zipPath} -d ${path.join(tempDir, '.gitnexus')}`);
  } catch (err) {
    throw new Error('Failed to unzip artifact. Make sure "unzip" is installed.');
  }

  // Register the repo
  const storagePath = path.join(tempDir, '.gitnexus');
  const metaPath = path.join(storagePath, 'meta.json');
  const metaRaw = await fs.readFile(metaPath, 'utf-8');
  const meta = JSON.parse(metaRaw);

  // Update meta with local temp path
  meta.repoPath = tempDir; 
  await fs.writeFile(metaPath, JSON.stringify(meta, null, 2));

  await registerRepo(tempDir, meta);
  
  return tempDir;
}
