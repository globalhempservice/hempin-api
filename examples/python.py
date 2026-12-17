"""Hemp law in a few countries, with the Python standard library only."""
import json
import urllib.request

API = "https://hempin.org/api/v1"

for country in ["fr", "de", "canada", "japan"]:
    req = urllib.request.Request(f"{API}/countries/{country}", headers={"accept": "application/json"})
    with urllib.request.urlopen(req) as res:
        body = json.load(res)
    print(body["summary"].splitlines()[0])
