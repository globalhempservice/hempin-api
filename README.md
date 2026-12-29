# Hemp'in API

[![test](https://github.com/globalhempservice/hempin-api/actions/workflows/test.yml/badge.svg)](https://github.com/globalhempservice/hempin-api/actions/workflows/test.yml)

Free, read-only facts about the **industrial hemp** industry, from [hempin.org](https://hempin.org):

- **Companies**: hemp builders, processors, textile and food makers, with what they make and where
- **Public tenders**: open public procurement that asks for hemp
- **Hemp law by country**: is hemp legal to grow, the THC limit, the authority, the source and the date it was checked
- **Encyclopedia**: plain definitions of hemp words (hempcrete, shives, decortication…)
- **Events**: upcoming hemp fairs and conferences
- **EU Circular Economy Act**: what the December 2026 proposal would change for a hemp company

No key, no account. Every answer carries its source, its date and the hempin.org link of each record.
Industrial hemp only: no CBD or THC products.

This repository holds the public side only: the API description, examples and the `hempin`
command-line tool. The hempin.org site itself is a separate, private codebase.

## Try it

```sh
curl "https://hempin.org/api/v1/companies?query=insulation&country=FR&limit=3"
curl "https://hempin.org/api/v1/countries/canada"
curl "https://hempin.org/api/v1/terms/hempcrete"
```

Each answer is JSON with two parts: `summary` (ready-to-read text with links) and `data`
(the structured record). Lists add `next_cursor` when there is another page.

| Route | What it answers |
|---|---|
| `GET /api/v1/companies?query=&country=&category=&limit=&cursor=` | Search companies |
| `GET /api/v1/companies/{slug}` | One company |
| `GET /api/v1/companies/{slug}/tenders` | Open tenders that fit that company |
| `GET /api/v1/tenders?country=&topic=&limit=&cursor=` | Open public tenders asking for hemp |
| `GET /api/v1/countries/{country}` | Hemp law in a country (code or name) |
| `GET /api/v1/terms/{term}` | Encyclopedia definition |
| `GET /api/v1/events?country=&limit=&cursor=` | Upcoming events |
| `GET /api/v1/circular-economy-act?company_type=&query=` | EU Circular Economy Act, read for hemp |

Full description: [`openapi.json`](openapi.json) (OpenAPI 3.1), also live at
<https://hempin.org/openapi.json>. Human docs: <https://hempin.org/developers>.

## Command line

```sh
npx hempin companies insulation --country FR
npx hempin law canada
npx hempin term hempcrete
npx hempin tenders --topic construction
npx hempin --help
```

Or install it: `npm install -g hempin`. Node 18 or newer, no dependencies.
Add `--json` to any command for the raw data, `--cursor <c>` for the next page.

## Python

```sh
pip install hempin
```

```python
import hempin

print(hempin.law("canada")["summary"])
for c in hempin.companies("insulation", country="FR")["data"]["companies"]:
    print(c["name"], c["city"])
for page in hempin.Client().pages("tenders", topic="construction"):
    print(page["summary"])
```

Python 3.10 or newer, standard library only. `python -m hempin law FR` for a quick answer.
Source: [`python/`](python/).

## Examples

- [`examples/curl.sh`](examples/curl.sh)
- [`examples/node.mjs`](examples/node.mjs): page through French insulation companies
- [`examples/python.py`](examples/python.py): standard library only

## For AI assistants (MCP)

The same data is a Model Context Protocol server at `https://hempin.org/mcp`
(listed in the official MCP Registry as `org.hempin/hempin`, and in the Claude connector directory).

## Limits and versions

- 60 requests per minute per address. Every answer says where you stand with `RateLimit` and
  `X-RateLimit-*` headers; a `429` comes with `Retry-After`.
- Search pages go 25 companies or 10 tenders deep; narrow the search with `country`,
  `category` or `topic` to see more.
- `v1` only grows: new routes and fields, never a removed or renamed one. A breaking change
  would ship as `/api/v2`, with `v1` kept at least six months and announced with
  `Deprecation` and `Sunset` headers. See [CHANGELOG.md](CHANGELOG.md).
- Errors are JSON: `{"error": {"code", "message", "hint", "docs"}}`.

## Using the data

Quote the date and link the hempin.org page of each record you use. Terms:
<https://hempin.org/legal/terms>. A fact is wrong or a company is missing? Use
"Suggest a fix" on its hempin.org page, or open an issue here.

## License

Code and docs in this repository: [MIT](LICENSE). The data served by the API stays under
the hempin.org terms.
