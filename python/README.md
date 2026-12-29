# hempin (Python)

Industrial hemp facts in Python: hemp companies, open public tenders, hemp law by country,
the hemp encyclopedia, events, and what the proposed EU Circular Economy Act means for a hemp
company. The official client for the free [Hemp'in API](https://hempin.org/developers).
No key, no account, standard library only (Python 3.10+).

```sh
pip install hempin
```

```python
import hempin

hempin.law("FR")["summary"]                      # "France: industrial hemp is legal ..."
hempin.companies("hempcrete", country="GB")       # search companies
hempin.company("hempcrete-cymru")                 # one company
hempin.company_tenders("hempcrete-cymru")         # tenders that fit it
hempin.tenders(country="FR", topic="construction")
hempin.term("decortication")
hempin.events(country="DE")
hempin.circular_economy_act(company_type="building")

client = hempin.Client()                          # or Client(base_url=..., timeout=...)
for page in client.pages("tenders", country="FR"):   # follows next_cursor
    print(page["summary"])
```

Every call returns the API's JSON: `summary` (plain text with links, ready to quote) and `data`
(the records); list calls add `next_cursor`. An error raises `hempin.HempinError` with `status`
and `message`. Limits: 60 requests a minute. Industrial hemp only: no CBD or THC products.

API description: https://hempin.org/openapi.json · Data: https://hempin.org · MIT licence.
