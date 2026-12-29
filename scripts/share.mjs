import { createHash } from 'node:crypto';
import { lstatSync, readFileSync } from 'node:fs';
import { share } from '../src/content/share.mjs';

export function checkShare(bytes) {
  if (share.path !== 'observatory.png' || bytes.length !== share.bytes || bytes.length > 250 * 1024 ||
      bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
      bytes.readUInt32BE(16) !== share.width || bytes.readUInt32BE(20) !== share.height ||
      createHash('sha256').update(bytes).digest('hex') !== share.sha256) {
    throw Error('Unapproved share image');
  }
  return bytes;
}

export function readShare() {
  const file = new URL('../public/observatory.png', import.meta.url);
  if (!lstatSync(new URL('../public', import.meta.url)).isDirectory()) throw Error('Invalid asset directory');
  const info = lstatSync(file);
  if (!info.isFile() || info.nlink !== 1 || info.size !== share.bytes) throw Error('Invalid share image file');
  return checkShare(readFileSync(file));
}
