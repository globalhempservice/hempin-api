# Changelog

## Python 0.1.0 (29 Dec 2026)

- First Python package: `pip install hempin`. Standard library only, the same calls as the command line, `Client.pages()` follows cursors.

## API v1

- **2026-12-17**: cursor pages (`cursor`, `next_cursor`) on companies, tenders and events;
  `RateLimit` headers; `API-Version: v1` header; versioning policy published.
- **2026-12-17**: REST API opened at `/api/v1` with an OpenAPI 3.1 description.
- **2026-12-07**: MCP server opened at `https://hempin.org/mcp`.

## hempin (command line)

- **0.1.0**: first release: companies, company, company-tenders, tenders, law, term, events, cea.
