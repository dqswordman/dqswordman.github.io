// The browser and the offline packer use the same authenticated format.
// Only the scoped, anonymous review fields are ever put in this archive.
const text = new TextEncoder();
const decode = value => Uint8Array.from(atob(value), ch => ch.charCodeAt(0));

export async function arenaKey(passcode, salt, usage) {
  if (typeof passcode !== 'string' || !/^[0-9]{6}$/.test(passcode)) throw new Error('Expected a six-digit passcode.');
  const material = await crypto.subtle.importKey('raw', text.encode(passcode), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, hash: 'SHA-256', iterations: 1000000 },
    material, { name: 'AES-GCM', length: 256 }, false, [usage],
  );
}

export function arenaCipher(iv, digest) {
  return { name: 'AES-GCM', iv, additionalData: text.encode('paper-arena:v1:' + digest) };
}

export async function openArena(envelope, passcode) {
  if (envelope.version !== 1) throw new Error('Unsupported archive.');
  const key = await arenaKey(passcode, decode(envelope.salt), 'decrypt');
  const plain = await crypto.subtle.decrypt(
    arenaCipher(decode(envelope.iv), envelope.publicDigest), key, decode(envelope.body),
  );
  try {
    return JSON.parse(new TextDecoder().decode(plain));
  } finally {
    new Uint8Array(plain).fill(0);
  }
}
