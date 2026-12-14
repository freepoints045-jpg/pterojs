import { execFileSync } from 'node:child_process';
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const catalogPath = path.join(root, 'registry', 'catalog.json');

function getRepository() {
    if (process.env.GITHUB_REPOSITORY) return process.env.GITHUB_REPOSITORY;

    try {
        const remote = execFileSync('git', ['config', '--get', 'remote.origin.url'], {
            cwd: root,
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
        }).trim();
        const match = remote.match(/(?:github\.com[:/])([^/]+\/[^/]+?)(?:\.git)?$/i);
        if (match) return match[1];
    } catch {
        // A local copy without a Git remote can still build a catalog.
    }

    return 'freepoints045-jpg/pterojs';
}

async function collectFiles(directory, relativeDirectory = '') {
    const entries = await readdir(path.join(directory, relativeDirectory), { withFileTypes: true });
    const files = [];

    for (const entry of entries) {
        if (entry.name.startsWith('.')) continue;
        const relativePath = relativeDirectory
            ? `${relativeDirectory}/${entry.name}`
            : entry.name;
        if (entry.isDirectory()) {
            files.push(...(await collectFiles(directory, relativePath)));
        } else if (entry.isFile() && entry.name !== 'meta.json') {
            files.push(relativePath);
        }
    }

    return files;
}

async function readItem(type, id) {
    const directory = path.join(root, type === 'theme' ? 'themes' : 'extensions', id);
    const metaPath = path.join(directory, 'meta.json');
    let meta = {};

    try {
        meta = JSON.parse(await readFile(metaPath, 'utf8'));
    } catch (error) {
        if (error.code !== 'ENOENT') {
            throw new Error(`Could not read ${path.relative(root, metaPath)}: ${error.message}`);
        }
    }

    const basePath = `${type === 'theme' ? 'themes' : 'extensions'}/${id}`;
    const files = (await collectFiles(directory)).sort();
    const entry = { ...(meta.entry || {}) };

    if (type === 'theme' && files.includes('assets/manifest.json')) {
        entry.assetsManifest = 'assets/manifest.json';
    }
    if (files.includes('client.css')) entry.clientCss = 'client.css';
    if (files.includes('client.js')) entry.clientJs = 'client.js';
    if (files.includes('admin.css')) entry.adminCss = 'admin.css';

    return {
        id,
        type,
        mode: meta.mode || (type === 'theme' ? 'frontend-bundle' : 'overlay'),
        name: meta.name || id,
        version: meta.version || '1.0.0',
        author: meta.author || 'PteroJS Registry',
        license: meta.license || 'MIT',
        summary: meta.summary || meta.description || `${meta.name || id} for PteroJS.`,
        description: meta.description || meta.summary || `${meta.name || id} for PteroJS.`,
        compatibleVersion: meta.compatibleVersion || '1.15.x',
        ...(meta.palette ? { palette: meta.palette } : {}),
        basePath,
        files,
        entry,
    };
}

async function scanItems(type) {
    const directory = path.join(root, type === 'theme' ? 'themes' : 'extensions');
    let entries;
    try {
        entries = await readdir(directory, { withFileTypes: true });
    } catch (error) {
        if (error.code === 'ENOENT') return [];
        throw error;
    }

    const items = [];
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
        if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
        items.push(await readItem(type, entry.name));
    }
    return items;
}

const catalog = {
    schemaVersion: 2,
    repository: getRepository(),
    branch: process.env.GITHUB_REF_NAME || 'main',
    updatedAt: new Date().toISOString(),
    items: [...(await scanItems('theme')), ...(await scanItems('extension'))],
};

await mkdir(path.dirname(catalogPath), { recursive: true });
await writeFile(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
console.log(`Built ${catalog.items.length} catalog items in ${path.relative(root, catalogPath)}.`);
