import { readFile, writeFile } from 'node:fs/promises';
import { createHash, randomBytes } from 'node:crypto';
import { resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { arenaCipher, arenaKey, openArena } from '../src/arena-vault.mjs';
import { resolveArena } from '../src/arena-model.mjs';
import { loadContent } from '../src/content.mjs';

const root = new URL('../', import.meta.url);
const publicFile = new URL('content/paper-arena.json', root);
const lockedFile = new URL('content/paper-arena.sealed.json', root);
const json = value => JSON.stringify(value, null, 2) + '\n';
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const encode = data => Buffer.from(data).toString('base64');

export function checkEnvelope(envelope, spec) {
  if (Object.keys(envelope).sort().join() !== 'body,iv,publicDigest,salt,version' ||
      envelope.version !== 1 || envelope.publicDigest !== digest(spec) ||
      ['iv','salt','body'].some(key => typeof envelope[key] !== 'string' ||
        encode(Buffer.from(envelope[key], 'base64')) !== envelope[key]) ||
      Buffer.from(envelope.iv, 'base64').length !== 12 || Buffer.from(envelope.salt, 'base64').length !== 16 ||
      Buffer.from(envelope.body, 'base64').length <= 16) {
    throw new Error('Invalid or outdated Arena archive. Repack it together with the public reviews.');
  }
}

export async function packArena(source, content, passcode) {
  const { publications, projects, profile } = content;
  const { rows } = resolveArena(source, publications, projects, profile.researchPhases);
  const reviewed = rows.filter(row => row.rank !== null);
  if (reviewed.length !== source.reviews.length)
    throw new Error('Remove out-of-scope reviews and renumber the private input before packing.');
  const visible = reviewed.filter(row => row.work);
  const matches = new Map(source.reviews.map(row => [row.id, row]));
  const { version, snapshotDate, rubricDate, tiers } = source;
  // Public ranks never indicate how many unreleased entries precede a paper.
  const reviews = visible.map(({id}, index) => ({ ...matches.get(id), rank: index + 1 }));
  const spec = { version, rubricDate, snapshotDate, tiers, reviews };
  const publicDigest = digest(spec);
  const salt = randomBytes(16), iv = randomBytes(12);
  const key = await arenaKey(passcode, salt, 'encrypt');
  // Full order is private, even for a public paper. No title, file or note is allowed.
  const entries = reviewed.map(({ id }) => matches.get(id));
  const body = await crypto.subtle.encrypt(arenaCipher(iv, publicDigest), key,
    new TextEncoder().encode(JSON.stringify(entries)));
  const envelope = { version: 1, publicDigest, salt: encode(salt), iv: encode(iv), body: encode(body) };
  checkEnvelope(envelope, spec);
  if (JSON.stringify(await openArena(envelope, passcode)) !== JSON.stringify(entries))
    throw new Error('Arena archive verification failed.');
  return { spec, envelope };
}

// Read from a masked terminal prompt. Never accept the passcode as a CLI argument.
export async function readPasscode(prompt = 'Arena passcode') {
  const input = process.stdin;
  if (!input.isTTY) throw new Error('Use an interactive terminal.');
  process.stdout.write(prompt + ' (six digits): ');
  input.setRawMode(true);
  try {
    return await new Promise((done, fail) => {
      let value = '';
      const finish = error => {
        input.off('data', receive);
        if (error) fail(error);
        else done(value);
      };
      function receive(bytes) {
        for (const ch of bytes.toString()) {
          if (ch === '\u0003') return finish(new Error('Cancelled.'));
          if (ch === '\r' || ch === '\n')
            return finish(value.length === 6 ? null : new Error('Expected six digits.'));
          if (ch === '\b' || ch === '\u007f') value = value.slice(0,-1);
          else if (/\d/.test(ch)) value += ch;
        }
      }
      input.on('data', receive);
      input.resume();
    });
  } finally {
    input.setRawMode(false);
    input.pause();
    process.stdout.write('\n');
  }
}

async function main() {
  const [mode, path] = process.argv.slice(2);
  if (!path || process.argv.length !== 4 || !['pack','export'].includes(mode))
    throw new Error('Specify pack or export and a private JSON path outside the repository.');
  const outside = relative(fileURLToPath(root), resolve(path));
  if (!isAbsolute(outside) && !/^\.\.(?:[\\/]|$)/.test(outside))
    throw new Error('Keep plaintext outside this repository.');
  const passcode = await readPasscode();
  if (mode === 'export') {
    const spec = JSON.parse(await readFile(publicFile,'utf8'));
    const envelope = JSON.parse(await readFile(lockedFile,'utf8'));
    checkEnvelope(envelope, spec);
    const reviews = await openArena(envelope, passcode);
    await writeFile(path, json({ ...spec, reviews }), { flag: 'wx', mode: 0o600 });
    return;
  }
  if (await readPasscode('Confirm passcode') !== passcode) throw new Error('Passcodes did not match.');
  const source = JSON.parse(await readFile(path,'utf8'));
  const { spec, envelope } = await packArena(source, await loadContent(root), passcode);
  await writeFile(lockedFile, json(envelope));
  await writeFile(publicFile, json(spec));
  console.log('Verified archive and updated public reviews.');
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url)
  await main().catch(error => { console.error(error.message); process.exitCode = 1; });
