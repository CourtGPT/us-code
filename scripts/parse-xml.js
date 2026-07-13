#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const xml2js = require('xml2js');

const ROOT_DIR = path.join(__dirname, '..');
const DOWNLOAD_DIR = path.join(ROOT_DIR, 'download');
const OUTPUT_DIR = path.join(ROOT_DIR, 'data', 'titles');
const METADATA_PATH = path.join(ROOT_DIR, 'data', 'metadata.json');

function scalar(node) {
  if (node === undefined || node === null) return '';
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(scalar).join('');
  if (typeof node !== 'object') return '';
  return [node._ || '', ...Object.entries(node)
    .filter(([key]) => !['_', '$'].includes(key))
    .map(([, value]) => scalar(value))].join('');
}

function cleanText(value) {
  return scalar(value).replace(/\s+/gu, ' ').trim();
}

function first(node, key) {
  return node && node[key] && node[key][0];
}

function findAll(node, key, result = []) {
  if (!node || typeof node !== 'object') return result;
  for (const [name, value] of Object.entries(node)) {
    if (name === key && Array.isArray(value)) result.push(...value);
    if (name !== '$' && name !== '_') {
      for (const child of Array.isArray(value) ? value : [value]) findAll(child, key, result);
    }
  }
  return result;
}

function collectNotes(section) {
  return findAll(section, 'note')
    .map((note) => cleanText(note))
    .filter(Boolean);
}

function collectSections(node, sourceRelease, titleNumber) {
  const sections = [];
  for (const section of [...findAll(node, 'section'), ...findAll(node, 'courtRule')]) {
    const identifier = section.$?.identifier || '';
    const match = identifier.match(/\/s([^/]+)$/u);
    const numNode = first(section, 'num');
    const sectionNumber = match?.[1] || numNode?.$?.value || '';
    if (!sectionNumber) continue;
    const heading = cleanText(first(section, 'heading')) || `Section ${sectionNumber}`;
    const content = cleanText(first(section, 'content'));
    const sourceIdentifier = identifier || `/us/usc/t${Number(titleNumber)}/s${sectionNumber}`;
    const sourceUrl = `https://uscode.house.gov/view.xhtml?req=${encodeURIComponent(sourceIdentifier)}`;
    const notes = collectNotes(section);
    sections.push({
      section: sectionNumber,
      sectionName: heading,
      text: content,
      notes,
      amendments: notes.filter((note) => /amend|public law|stat\./iu.test(note)),
      effectiveDate: null,
      sourceUrl,
      sourceRelease,
      title: titleNumber,
    });
  }
  return sections.sort((a, b) => a.section.localeCompare(b.section, undefined, { numeric: true }));
}

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/gu, '-').replace(/^-|-$/gu, '');
}

async function parseXmlFile(xmlPath, release) {
  const xml = fs.readFileSync(xmlPath, 'utf8');
  const parsed = await xml2js.parseStringPromise(xml, { explicitArray: true, trim: true });
  const document = parsed.uscDoc;
  if (!document) throw new Error(`Missing uscDoc root in ${xmlPath}`);
  const meta = first(document, 'meta') || {};
  const titleNode = findAll(first(document, 'main'), 'title')[0] || findAll(document, 'appendix')[0];
  if (!titleNode) throw new Error(`Missing title or appendix element in ${xmlPath}`);
  const titleNumber = String(first(meta, 'docNumber') || path.basename(xmlPath).match(/usc([0-9]+)\.xml$/u)?.[1] || '').padStart(2, '0');
  const titleName = cleanText(first(titleNode, 'heading')) || cleanText(first(meta, 'dc:title')) || `Title ${titleNumber}`;
  const identifier = titleNode.$?.identifier || `/us/usc/t${Number(titleNumber)}`;
  const sections = collectSections(document, release.releasePoint, titleNumber);
  if (!sections.length && !titleNumber.toLowerCase().endsWith('a')) throw new Error(`No sections found in ${xmlPath}`);
  return {
    title: titleNumber,
    titleName,
    sourceRelease: release.releasePoint,
    sourceUrl: `https://uscode.house.gov/view.xhtml?req=${encodeURIComponent(identifier)}`,
    sections,
  };
}

async function parseXML({ inputDir = path.join(DOWNLOAD_DIR, 'xml'), outputDir = OUTPUT_DIR, metadataPath = METADATA_PATH, releasePath = path.join(DOWNLOAD_DIR, 'release.json') } = {}) {
  const release = JSON.parse(fs.readFileSync(releasePath, 'utf8'));
  const xmlFiles = fs.readdirSync(inputDir, { recursive: true })
    .filter((entry) => entry.toLowerCase().endsWith('.xml'))
    .map((entry) => path.join(inputDir, entry))
    .sort();
  if (!xmlFiles.length) throw new Error(`No XML files found in ${inputDir}`);

  const stagingDir = `${outputDir}.staging`;
  fs.rmSync(stagingDir, { recursive: true, force: true });
  fs.mkdirSync(stagingDir, { recursive: true });
  const titles = [];
  for (const xmlFile of xmlFiles) {
    const title = await parseXmlFile(xmlFile, release);
    const filename = `title-${title.title}-${slugify(title.titleName)}.json`;
    fs.writeFileSync(path.join(stagingDir, filename), `${JSON.stringify(title, null, 2)}\n`);
    titles.push(title);
  }
  fs.mkdirSync(path.dirname(metadataPath), { recursive: true });
  const metadata = {
    source: release.source,
    sourceUrl: release.sourcePage,
    archiveUrl: release.archiveUrl,
    releasePoint: release.releasePoint,
    publicLaw: release.publicLaw,
    releaseDate: release.releaseDate,
    titleCount: titles.length,
    sectionCount: titles.reduce((count, title) => count + title.sections.length, 0),
    parser: 'scripts/parse-xml.js',
  };
  fs.rmSync(outputDir, { recursive: true, force: true });
  fs.renameSync(stagingDir, outputDir);
  fs.writeFileSync(metadataPath, `${JSON.stringify(metadata, null, 2)}\n`);
  return metadata;
}

if (require.main === module) {
  parseXML().then((metadata) => console.log(`Parsed ${metadata.titleCount} titles and ${metadata.sectionCount} sections`)).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { cleanText, parseXML, parseXmlFile };
