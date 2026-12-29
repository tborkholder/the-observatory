import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lstatSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { reviewedResume, resumeAsset } from '../src/content/resume.mjs';

const pdf = reviewedResume;
if ((resumeAsset !== null && resumeAsset !== pdf) ||
    pdf.sourcePath !== 'public/resume/travis-borkholder-resume.pdf' ||
    pdf.outputPath !== pdf.sourcePath.slice(7) || pdf.href !== '/' + pdf.outputPath ||
    pdf.mediaType !== 'application/pdf' || pdf.downloadName !== 'Travis_Borkholder_Resume.pdf' ||
    !Number.isSafeInteger(pdf.bytes) || pdf.bytes <= 0 || !/^[a-f0-9]{64}$/.test(pdf.sha256)) {
  throw Error('Invalid resume approval');
}

export function checkResume(bytes) {
  if (!resumeAsset || bytes.length !== pdf.bytes || !bytes.subarray(0, 5).equals(Buffer.from('%PDF-')) ||
      createHash('sha256').update(bytes).digest('hex') !== pdf.sha256) {
    throw Error('Resume bytes differ from approval');
  }
  return bytes;
}

// Only inspect the reserved path, one component at a time, before reading.
export function readResume(base, source = true) {
  let path = fileURLToPath(base);
  for (const part of source ? ['public', 'resume'] : ['resume']) {
    path = join(path, part);
    const info = lstatSync(path, { throwIfNoEntry: false });
    if (!info && !resumeAsset) return null;
    if (!info?.isDirectory() || info.isSymbolicLink()) throw Error('Missing or linked resume directory');
  }
  const file = join(path, 'travis-borkholder-resume.pdf');
  const info = lstatSync(file, { throwIfNoEntry: false });
  if (!info && !resumeAsset) return null;
  if (!resumeAsset || !info?.isFile() || info.nlink !== 1 || info.size !== pdf.bytes) {
    throw Error('Unexpected or invalid resume file');
  }
  return checkResume(readFileSync(file));
}
