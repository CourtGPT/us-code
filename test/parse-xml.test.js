const fs = require('fs');
const os = require('os');
const path = require('path');
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseXML } = require('../scripts/parse-xml');

const fixtureDir = path.join(__dirname, 'fixtures');

test('parses USLM fixture deterministically', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'us-code-test-'));
  const inputDir = path.join(tempDir, 'xml');
  const outputDir = path.join(tempDir, 'titles');
  const metadataPath = path.join(tempDir, 'metadata.json');
  fs.mkdirSync(inputDir, { recursive: true });
  fs.copyFileSync(path.join(fixtureDir, 'usc01.xml'), path.join(inputDir, 'usc01.xml'));
  fs.copyFileSync(path.join(fixtureDir, 'usc05A.xml'), path.join(inputDir, 'usc05A.xml'));
  fs.copyFileSync(path.join(fixtureDir, 'usc50A.xml'), path.join(inputDir, 'usc50A.xml'));
  const releasePath = path.join(tempDir, 'release.json');
  fs.writeFileSync(releasePath, JSON.stringify({
    source: 'Office of the Law Revision Counsel',
    sourcePage: 'https://uscode.house.gov/download/download.shtml',
    archiveUrl: 'https://example.test/usc.zip',
    releasePoint: '119-100',
    publicLaw: 'Public Law 119-100',
    releaseDate: '06/26/2026'
  }));
  const first = await parseXML({ inputDir, outputDir, metadataPath, releasePath });
  const firstOutput = fs.readFileSync(path.join(outputDir, 'title-01-general-provisions.json'), 'utf8');
  const firstAppendixOutput = fs.readFileSync(path.join(outputDir, 'title-5a-title-5-appendix.json'), 'utf8');
  const firstEmptyAppendixOutput = fs.readFileSync(path.join(outputDir, 'title-50a-title-50-appendix.json'), 'utf8');
  const second = await parseXML({ inputDir, outputDir, metadataPath, releasePath });
  const secondOutput = fs.readFileSync(path.join(outputDir, 'title-01-general-provisions.json'), 'utf8');
  const secondAppendixOutput = fs.readFileSync(path.join(outputDir, 'title-5a-title-5-appendix.json'), 'utf8');
  const secondEmptyAppendixOutput = fs.readFileSync(path.join(outputDir, 'title-50a-title-50-appendix.json'), 'utf8');
  assert.deepEqual(first, second);
  assert.equal(firstOutput, secondOutput);
  assert.equal(firstOutput, secondOutput);
  assert.equal(firstAppendixOutput, secondAppendixOutput);
  assert.equal(firstEmptyAppendixOutput, secondEmptyAppendixOutput);
  assert.equal(first.titleCount, 3);
  assert.ok(first.sectionCount >= 3);
});
