const fs = require('fs');
const os = require('os');
const path = require('path');
const test = require('node:test');
const assert = require('node:assert/strict');
const { validate } = require('../scripts/validate');

test('rejects empty title data', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'us-code-validation-'));
  const dataDir = path.join(tempDir, 'titles');
  fs.mkdirSync(dataDir);
  fs.writeFileSync(path.join(tempDir, 'metadata.json'), JSON.stringify({ releasePoint: '119-100', titleCount: 0, sectionCount: 0 }));
  assert.throws(() => validate({ dataDir, metadataPath: path.join(tempDir, 'metadata.json') }), /No title JSON files/);
});
