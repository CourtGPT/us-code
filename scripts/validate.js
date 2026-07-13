#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'data', 'titles');
const METADATA_PATH = path.join(ROOT_DIR, 'data', 'metadata.json');

function validateTitle(title, filename) {
  const required = ['title', 'titleName', 'sourceRelease', 'sourceUrl', 'sections'];
  for (const field of required) {
    if (title[field] === undefined || title[field] === null || title[field] === '') {
      throw new Error(`${filename}: missing ${field}`);
    }
  }
  const isAppendix = String(title.title).toLowerCase().endsWith('a');
  if (!Array.isArray(title.sections) || (!title.sections.length && !isAppendix)) throw new Error(`${filename}: sections must be non-empty`);
  for (const [index, section] of title.sections.entries()) {
    for (const field of ['section', 'sectionName', 'text', 'sourceUrl']) {
      if (section[field] === undefined || section[field] === null) throw new Error(`${filename}: sections[${index}] missing ${field}`);
    }
  }
}

function validate({ dataDir = DATA_DIR, metadataPath = METADATA_PATH } = {}) {
  if (!fs.existsSync(dataDir)) throw new Error(`Data directory does not exist: ${dataDir}`);
  const files = fs.readdirSync(dataDir).filter((file) => file.endsWith('.json')).sort();
  if (!files.length) throw new Error('No title JSON files found');
  const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
  if (!metadata.releasePoint || !metadata.titleCount || !metadata.sectionCount) throw new Error('metadata.json is incomplete');
  let sectionCount = 0;
  for (const file of files) {
    const title = JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'));
    validateTitle(title, file);
    sectionCount += title.sections.length;
  }
  if (metadata.titleCount !== files.length) throw new Error(`metadata titleCount ${metadata.titleCount} does not match ${files.length}`);
  if (metadata.sectionCount !== sectionCount) throw new Error(`metadata sectionCount ${metadata.sectionCount} does not match ${sectionCount}`);
  return { titleCount: files.length, sectionCount };
}

if (require.main === module) {
  try {
    const result = validate();
    console.log(`Validated ${result.titleCount} titles and ${result.sectionCount} sections`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { validate, validateTitle };
