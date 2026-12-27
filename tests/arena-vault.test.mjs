import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createHash, randomInt } from 'node:crypto';
import { projectRoot } from '../scripts/build.mjs';
import { checkEnvelope, packArena } from '../scripts/pack-arena.mjs';
import { openArena } from '../src/arena-vault.mjs';

const read = async path => readFile(new URL(path, projectRoot), 'utf8');
const spec = JSON.parse(await read('content/paper-arena.json'));
const source = { ...spec, reviews: [
  { id:'tbd-995', phaseId:'stage-1', rank:1, tier:2, score:8.25 },
  { id:'demo', phaseId:'stage-1', rank:2, tier:3, score:7.25 },
  { id:'tbd-996', phaseId:'stage-2', rank:3, tier:5, score:null },
] };
const content = {
  publications:[{id:'demo',title:'Public work'}, {id:'new-work',title:'Pending work'}],
  projects:[], profile:{ researchPhases:[{id:'stage-1'}, {id:'stage-2'}] },
};
const digits = n => String(n).padStart(6,'0');
const passcode = digits(randomInt(100000));
const other = digits(randomInt(100000,1000000));
const packed = await packArena(source, content, passcode);

test('packing separates public ranks and round-trips just the allowed review fields', async () => {
  assert.deepEqual(packed.spec.reviews, [{ ...source.reviews[1], rank:1 }]);
  assert.doesNotMatch(JSON.stringify(packed), /tbd-|Public work|Pending work|stage-2/);
  assert.deepEqual(await openArena(packed.envelope, passcode), source.reviews);
  const second = await packArena(source, content, passcode);
  assert.deepEqual(second.spec, packed.spec);
  for (const key of ['salt','iv','body']) assert.notEqual(second.envelope[key],packed.envelope[key]);
});

test('invalid input, incorrect passcodes and modified archives never open', async () => {
  const { envelope } = packed;
  for (const invalid of ['12', '1234567', 'abcdef', ' 34567'])
    await assert.rejects(openArena(envelope, invalid), /six-digit/);
  await assert.rejects(openArena(envelope, other), { name:'OperationError' });
  const body = Buffer.from(envelope.body,'base64');
  body[0] ^= 1;
  await assert.rejects(openArena({...envelope,body:body.toString('base64')},passcode), { name:'OperationError' });
  await assert.rejects(openArena({...envelope,publicDigest:'changed'},passcode), { name:'OperationError' });
  await assert.rejects(openArena({...envelope,version:2},passcode), /Unsupported/);
});

test('stale archives, malformed envelopes, extra metadata and ineligible works block publication', async () => {
  const { envelope, spec: published } = packed;
  assert.throws(() => checkEnvelope(envelope,source), /outdated/);
  for (const change of [{body:'!'}, {salt:''}, {iv:'AA=='}, {version:2}, {unreleased:[]}])
    assert.throws(() => checkEnvelope({...envelope,...change},published), /Invalid/);
  for (const field of ['title','pdf','notes','author','url']) {
    const reviews = [{...source.reviews[0], [field]:'not allowed'}];
    await assert.rejects(packArena({...source, reviews},content,passcode), /Unexpected field/);
  }
  const publications = [{...content.publications[0],group:'ei'}];
  await assert.rejects(packArena(source,{...content,publications},passcode), /out-of-scope/);
});

test('both built boards ship only public markup and refer to the same sealed, versioned asset', async () => {
  const sealed = JSON.parse(await read('content/paper-arena.sealed.json'));
  checkEnvelope(sealed,spec);
  const files = await readdir(new URL('dist/assets/',projectRoot));
  const archives = files.filter(name => name.startsWith('arena-locked.'));
  assert.equal(archives.length,1);
  assert.deepEqual(JSON.parse(await read('dist/assets/'+archives[0])),sealed);
  for (const prefix of ['','zh/']) {
    const board = await read('dist/'+prefix+'paper-arena/index.html');
    assert.ok(board.includes('/assets/'+archives[0]+'"'));
    assert.equal((board.match(/data-arena-row/g) ?? []).length,spec.reviews.length);
    assert.doesNotMatch(board, /entry-tbd-|data-scope="anonymous"|data-visitors|data-keywords="TBD"/);
    const boot = board.match(/<script>([\s\S]*?)<\/script>/)[1];
    const hash = createHash('sha256').update(boot).digest('base64');
    assert.ok(board.includes("script-src 'self' 'sha256-"+hash+"'"));
    assert.ok(!board.includes(sealed.body));
    assert.doesNotMatch(await read('dist/'+prefix+'index.html'),/arena-locked\.|entry-tbd-|scope=all/);
  }
});
