"""Offline tests: the client builds the right URLs and reads errors. Run: python -m unittest discover python/tests"""
import io
import json
import sys
import unittest
import urllib.error
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
import hempin  # noqa: E402


class FakeRes(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def answer(pages):
    calls = []

    def urlopen(req, timeout=None):
        calls.append(req.full_url)
        return FakeRes(json.dumps(pages[len(calls) - 1]).encode())

    return calls, urlopen


class ClientTest(unittest.TestCase):
    def test_urls(self):
        calls, fake = answer([{"summary": "x"}] * 4)
        c = hempin.Client(base_url="https://example.test/")
        with mock.patch("urllib.request.urlopen", fake):
            c.companies(query="hemp crete", country="FR", limit=5)
            c.law("Côte d'Ivoire")
            c.company_tenders("a/b")
            c.circular_economy_act(company_type="building")
        self.assertEqual(calls[0], "https://example.test/api/v1/companies?query=hemp+crete&country=FR&limit=5")
        self.assertEqual(calls[1], "https://example.test/api/v1/countries/C%C3%B4te%20d%27Ivoire")
        self.assertEqual(calls[2], "https://example.test/api/v1/companies/a%2Fb/tenders")
        self.assertEqual(calls[3], "https://example.test/api/v1/circular-economy-act?company_type=building")

    def test_pages_follow_cursor(self):
        calls, fake = answer([{"next_cursor": "c2"}, {"next_cursor": None}])
        with mock.patch("urllib.request.urlopen", fake):
            pages = list(hempin.Client(base_url="https://e.test").pages("tenders", country="FR"))
        self.assertEqual(len(pages), 2)
        self.assertIn("cursor=c2", calls[1])

    def test_error(self):
        def fake(req, timeout=None):
            raise urllib.error.HTTPError(req.full_url, 404, "Not Found", {}, io.BytesIO(b'{"error":"no such country"}'))

        with mock.patch("urllib.request.urlopen", fake):
            with self.assertRaises(hempin.HempinError) as e:
                hempin.Client(base_url="https://e.test").law("xx")
        self.assertEqual(e.exception.status, 404)
        self.assertEqual(e.exception.message, "no such country")


if __name__ == "__main__":
    unittest.main()
