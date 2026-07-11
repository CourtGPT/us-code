#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DOWNLOAD_DIR="${ROOT_DIR}/download"
SOURCE_PAGE="https://uscode.house.gov/download/download.shtml"

rm -rf "${DOWNLOAD_DIR}"
mkdir -p "${DOWNLOAD_DIR}/xml"

curl --fail --location --silent --show-error --retry 3 --retry-delay 2 \
  "${SOURCE_PAGE}" -o "${DOWNLOAD_DIR}/release-page.html"

python3 - "${DOWNLOAD_DIR}/release-page.html" "${DOWNLOAD_DIR}/release.json" <<'PY'
import json
import re
import sys
from html import unescape
from pathlib import Path

html = Path(sys.argv[1]).read_text(encoding="utf-8")
html = unescape(html)

release_match = re.search(
    r"Current Release Point.*?Public Law\s+([0-9]+)-([0-9]+)\s*\(([^)]+)\)",
    html,
    flags=re.IGNORECASE | re.DOTALL,
)
archive_match = re.search(
    r'href="([^"]*xml_uscAll@([0-9]+)-([0-9]+)\.zip)"',
    html,
    flags=re.IGNORECASE,
)

if not release_match or not archive_match:
    raise SystemExit("Could not locate the current OLRC release point and XML archive")

congress, law_number, release_date = release_match.groups()
relative_url, archive_congress, archive_law = archive_match.groups()
if (congress, law_number) != (archive_congress, archive_law):
    raise SystemExit("OLRC release point and XML archive identifiers do not match")

if relative_url.startswith("http"):
    archive_url = relative_url
else:
    archive_url = "https://uscode.house.gov/download/" + relative_url.lstrip("/")

Path(sys.argv[2]).write_text(
    json.dumps(
        {
            "source": "Office of the Law Revision Counsel",
            "sourcePage": "https://uscode.house.gov/download/download.shtml",
            "releasePoint": f"{congress}-{law_number}",
            "publicLaw": f"Public Law {congress}-{law_number}",
            "releaseDate": release_date,
            "archiveUrl": archive_url,
        },
        indent=2,
    )
    + "\n",
    encoding="utf-8",
)
PY

ARCHIVE_URL="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["archiveUrl"])' "${DOWNLOAD_DIR}/release.json")"
curl --fail --location --silent --show-error --retry 3 --retry-delay 2 \
  "${ARCHIVE_URL}" -o "${DOWNLOAD_DIR}/usc.xml.zip"
unzip -q -t "${DOWNLOAD_DIR}/usc.xml.zip"
unzip -q "${DOWNLOAD_DIR}/usc.xml.zip" -d "${DOWNLOAD_DIR}/xml"

echo "Downloaded OLRC release $(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["releasePoint"])' "${DOWNLOAD_DIR}/release.json")"
