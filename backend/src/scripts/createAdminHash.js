import bcrypt from 'bcryptjs';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const envPath = fileURLToPath(new URL('../../.env', import.meta.url));

async function savePasswordHash(hash) {
  const contents = await readFile(envPath, 'utf8');
  const newline = contents.includes('\r\n') ? '\r\n' : '\n';
  const lines = contents.split(/\r?\n/);
  const hashLines = lines
    .map((line, index) => /^\s*ADMIN_PASSWORD_HASH\s*=/.test(line) ? index : -1)
    .filter((index) => index >= 0);

  if (hashLines.length > 1) {
    throw new Error('backend/.env has multiple ADMIN_PASSWORD_HASH entries.');
  }
  if (hashLines.length === 1) {
    lines[hashLines[0]] = `ADMIN_PASSWORD_HASH=${hash}`;
  } else {
    lines.push(`ADMIN_PASSWORD_HASH=${hash}`);
  }

  const updatedContents = lines.join(newline);
  if (dotenv.parse(updatedContents).ADMIN_PASSWORD_HASH !== hash) {
    throw new Error('Generated hash could not be verified in backend/.env.');
  }
  await writeFile(envPath, updatedContents, 'utf8');
}

if (!process.stdin.isTTY || !process.stdin.setRawMode) {
  throw new Error('Run this command in an interactive terminal so the password is not echoed.');
}

process.stdout.write('Admin password (input hidden): ');
process.stdin.setRawMode(true);
process.stdin.resume();
process.stdin.setEncoding('utf8');

let password = '';
function finish() {
  process.stdin.setRawMode(false);
  process.stdin.pause();
  process.stdin.removeListener('data', onInput);
}

async function onInput(key) {
  if (key === '\u0003') {
    finish();
    process.stdout.write('\nCancelled.\n');
    process.exitCode = 1;
    return;
  }
  if (key === '\r' || key === '\n') {
    finish();
    process.stdout.write('\n');
    if (password.length < 12) {
      process.stderr.write('Use a password with at least 12 characters.\n');
      process.exitCode = 1;
      return;
    }
    try {
      const hash = await bcrypt.hash(password, 12);
      password = '';
      await savePasswordHash(hash);
      process.stdout.write('ADMIN_PASSWORD_HASH saved in backend/.env. Restart the backend before signing in.\n');
    } catch (error) {
      password = '';
      process.stderr.write(`Could not update backend/.env: ${error.message}\n`);
      process.exitCode = 1;
    }
    return;
  }
  if (key === '\u007f' || key === '\b') {
    password = password.slice(0, -1);
    return;
  }
  password += key;
}

process.stdin.on('data', onInput);
