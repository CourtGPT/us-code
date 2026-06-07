# United States Code

Complete United States Code in structured JSON format. Mirror of [uscode.house.gov](https://uscode.house.gov) with automated weekly updates.

## Overview

This repository maintains a complete, up-to-date mirror of the United States Code in machine-readable JSON format. All data is sourced from the official Office of the Law Revision Counsel (OLRC) at the US House of Representatives.

## Data Sources

- **Primary**: [uscode.house.gov/download](https://uscode.house.gov/download/download.shtml)
- **Format**: XML (USLM schema) converted to JSON
- **Update Frequency**: Weekly (Sundays at 00:00 UTC)
- **License**: Public Domain (17 U.S.C. § 105)

## Repository Structure

```
us-code/
├── README.md
├── data/
│   ├── titles/
│   │   ├── title-01-general-provisions.json
│   │   ├── title-02-the-congress.json
│   │   └── ... (all 53 titles)
│   └── metadata.json
├── schema/
│   └── us-code-section.schema.json
├── scripts/
│   ├── download.sh              # Download from uscode.house.gov
│   ├── parse-xml.js             # Parse XML to JSON
│   └── validate.js              # Validate against schema
└── .github/workflows/
    ├── weekly-update.yml        # Automated weekly updates
    └── validate.yml             # PR validation
```

## Data Format

Each title is stored as a JSON file containing all sections:

```json
{
  "title": "1",
  "titleName": "General Provisions",
  "chapter": "1",
  "chapterName": "Rules of Construction",
  "section": "1",
  "sectionName": "Words denoting number, gender, and so forth",
  "text": "...",
  "notes": [],
  "amendments": [],
  "effectiveDate": "...",
  "sourceUrl": "https://uscode.house.gov/view.xhtml?req=...",
  "lastUpdated": "2026-06-06"
}
```

## Current Status

- **Last Updated**: See latest commit date
- **Current Release Point**: Public Law 119-95 (05/29/2026)
- **Total Titles**: 53 (plus appendices)
- **Total Sections**: ~60,000+

## Usage

### Download Latest Release

```bash
# Clone the repository
git clone https://github.com/CourtGPT/us-code.git

# Or download specific title
curl -O https://raw.githubusercontent.com/CourtGPT/us-code/main/data/titles/title-01-general-provisions.json
```

### Programmatic Access

```javascript
const usCode = require('./data/titles/title-01-general-provisions.json');

// Find specific section
const section1 = usCode.sections.find(s => s.section === '1');
console.log(section1.text);
```

## Automation

This repository is automatically updated every Sunday at 00:00 UTC via GitHub Actions:

1. Downloads latest XML from uscode.house.gov
2. Parses XML to structured JSON
3. Validates against schema
4. Commits changes if detected
5. Tags release with date

## Contributing

We welcome contributions! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.

## Legal Notice

All data in this repository is sourced from official US government publications and is in the **public domain** pursuant to 17 U.S.C. § 105. This repository is an independent mirror and is not affiliated with or endorsed by the US House of Representatives or the Office of the Law Revision Counsel.

## Related Projects

- [congress-tracker](https://github.com/CourtGPT/congress-tracker) - Track congressional bills and votes
- [house-documents](https://github.com/CourtGPT/house-documents) - House XML documents archive
- [caselaw-access](https://github.com/CourtGPT/caselaw-access) - Public domain case law

## About CourtGPT

[CourtGPT](https://courtgpt.ai) is building open-source legal data tools and AI-powered legal research. Follow us on [X @courtgpt](https://x.com/courtgpt).

---

**Disclaimer**: This repository is for informational purposes only. It does not constitute legal advice. Always consult official sources and qualified legal professionals for legal matters.
