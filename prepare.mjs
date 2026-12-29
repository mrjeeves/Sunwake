// Prepare a validated public build locally. No network calls or publishing.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const check = process.argv[2] === '--check';
if (!process.argv[2]) throw Error('Pass a validated .amsapp path or --check');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const file = 'Sunwake.amsapp';
const data = readFileSync(check ? file : process.argv[2]);
const end = data.indexOf(10, 8);
assert.equal(data.toString('ascii', 0, 8), 'AMSAPP2\n');
assert(end > 8 && end <= 131080);
const app = JSON.parse(data.toString('utf8', 8, end));
assert.equal(app.format, 'ams.app/v1');
assert.equal(app.id, 'games.sunwake');
assert.equal(app.name, 'Sunwake');
assert.equal(app.visibility, 'public');
assert.equal(app.view, 'page');
assert.match(app.version, /^\d+\.\d+\.\d+$/);
assert(!app.signal && !app.requests?.length && !app.network);
const { bundle, multiplayer, players, dropIn } = app.page;
assert(multiplayer === true && players === 6 && dropIn === true);
const archive = data.subarray(end + 1);
assert.equal(archive.length, bundle.bytes);
assert.equal(sha256(archive), bundle.sha256);
const indexEnd = 4 + archive.readUInt32BE(0);
const index = JSON.parse(archive.toString('utf8', 4, indexEnd));
assert.deepEqual(index, [['index.html', bundle.unpacked, archive.length - indexEnd]]);
const page = gunzipSync(archive.subarray(indexEnd), { maxOutputLength: 64 * 1024 * 1024 });
assert.equal(page.length, bundle.unpacked);
assert(page.includes('<title>Sunwake</title>'));
assert.match(app.icon, /^data:image\/png;base64,/);
const icon = Buffer.from(app.icon.split(',')[1], 'base64');
assert.equal(icon.readUInt32BE(0), 0x89504e47);

const tag = 'v' + app.version;
const raw = 'https://raw.githubusercontent.com/mrjeeves/Sunwake/' + tag + '/';
const releases = 'https://github.com/mrjeeves/Sunwake/releases';
const metadata = {
  id: app.id, name: app.name, version: app.version,
  description: 'Fly a paper glider through ten magical regions, deliver letters and explore with friends.',
  url: raw + file, bytes: data.length, sha256: sha256(data),
  icon: raw + 'icon.png', multiplayer, players, dropIn,
  release: releases + '/tag/' + tag,
  download: releases + '/download/' + tag + '/' + file,
  play: 'https://sunwake-flight.sappysouffle33.chatgpt.site/'
};
const json = JSON.stringify(metadata, null, 2) + '\n';
if (check) {
  assert.equal(readFileSync('latest.json', 'utf8'), json);
  assert(readFileSync('icon.png').equals(icon));
} else {
  writeFileSync(file, data);
  writeFileSync('icon.png', icon);
  writeFileSync('latest.json', json);
}
console.log(tag, data.length, metadata.sha256);
