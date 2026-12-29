"""hempin: the Hemp'in API in Python. Standard library only, Python 3.10+.

Reads the same public, read-only data as https://hempin.org/developers.
No key or account needed.

    >>> import hempin
    >>> law = hempin.law("FR")
    >>> print(law["summary"].splitlines()[0])
"""
from __future__ import annotations

import json
import os
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, Iterator, Optional

__all__ = ["Client", "HempinError", "companies", "company", "company_tenders", "tenders", "law", "term", "events", "circular_economy_act"]
__version__ = "0.1.0"

DEFAULT_BASE = "https://hempin.org"


class HempinError(Exception):
    """The API answered with an error (status and message from the server)."""

    def __init__(self, status: int, message: str):
        super().__init__(f"{status}: {message}")
        self.status = status
        self.message = message


class Client:
    """A small client for https://hempin.org/api/v1. Every method returns the API's JSON as a dict:
    `summary` (plain text, ready to quote) and `data` (the records), plus `next_cursor` on lists."""

    def __init__(self, base_url: Optional[str] = None, timeout: float = 30.0):
        self.base_url = (base_url or os.environ.get("HEMPIN_API_URL") or DEFAULT_BASE).rstrip("/")
        self.timeout = timeout

    def get(self, path: str, **params: Any) -> Dict[str, Any]:
        """GET any /api/v1 path. Parameters set to None are left out."""
        query = {k: str(v) for k, v in params.items() if v is not None}
        url = f"{self.base_url}{path}" + (f"?{urllib.parse.urlencode(query)}" if query else "")
        req = urllib.request.Request(url, headers={"accept": "application/json", "user-agent": f"hempin-python/{__version__}"})
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as res:
                return json.load(res)
        except urllib.error.HTTPError as e:
            try:
                body = json.load(e)
                msg = body.get("error") or body.get("message") or e.reason
            except Exception:
                msg = e.reason
            raise HempinError(e.code, str(msg)) from None

    # ── lists (cursor pages) ─────────────────────────────────────────────
    def companies(self, query: Optional[str] = None, country: Optional[str] = None, category: Optional[str] = None,
                  limit: Optional[int] = None, cursor: Optional[str] = None) -> Dict[str, Any]:
        """Search hemp companies by words, country (ISO code) and category."""
        return self.get("/api/v1/companies", query=query, country=country, category=category, limit=limit, cursor=cursor)

    def tenders(self, country: Optional[str] = None, topic: Optional[str] = None,
                limit: Optional[int] = None, cursor: Optional[str] = None) -> Dict[str, Any]:
        """Open public tenders that ask for hemp (topics: construction, insulation, textile, ...)."""
        return self.get("/api/v1/tenders", country=country, topic=topic, limit=limit, cursor=cursor)

    def events(self, country: Optional[str] = None, limit: Optional[int] = None, cursor: Optional[str] = None) -> Dict[str, Any]:
        """Upcoming industrial hemp events."""
        return self.get("/api/v1/events", country=country, limit=limit, cursor=cursor)

    def pages(self, method: str, **params: Any) -> Iterator[Dict[str, Any]]:
        """Every page of a list method, following next_cursor: `for page in client.pages("tenders", country="FR")`."""
        fn = getattr(self, method)
        cursor = params.pop("cursor", None)
        while True:
            page = fn(cursor=cursor, **params)
            yield page
            cursor = page.get("next_cursor")
            if not cursor:
                return

    # ── single records ───────────────────────────────────────────────────
    def company(self, slug: str) -> Dict[str, Any]:
        """One company by its hempin.org slug."""
        return self.get(f"/api/v1/companies/{_seg(slug)}")

    def company_tenders(self, slug: str) -> Dict[str, Any]:
        """Open tenders that fit one company."""
        return self.get(f"/api/v1/companies/{_seg(slug)}/tenders")

    def law(self, country: str) -> Dict[str, Any]:
        """Hemp law in one country (ISO code or name: "FR", "Canada")."""
        return self.get(f"/api/v1/countries/{_seg(country)}")

    def term(self, word: str) -> Dict[str, Any]:
        """A hemp encyclopedia definition."""
        return self.get(f"/api/v1/terms/{_seg(word)}")

    def circular_economy_act(self, query: Optional[str] = None, company_type: Optional[str] = None) -> Dict[str, Any]:
        """What the proposed EU Circular Economy Act would change for a hemp company."""
        return self.get("/api/v1/circular-economy-act", query=query, company_type=company_type)


def _seg(value: str) -> str:
    return urllib.parse.quote(str(value).strip(), safe="")


_default = Client()
companies = _default.companies
company = _default.company
company_tenders = _default.company_tenders
tenders = _default.tenders
law = _default.law
term = _default.term
events = _default.events
circular_economy_act = _default.circular_economy_act
