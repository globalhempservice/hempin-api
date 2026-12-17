#!/bin/sh
# Hemp'in API with curl. No key needed.
API=https://hempin.org/api/v1

curl -s "$API/companies?query=hempcrete&country=FR&limit=5"
curl -s "$API/companies/isohemp"
curl -s "$API/companies/isohemp/tenders"
curl -s "$API/tenders?topic=construction"
curl -s "$API/countries/de"
curl -s "$API/terms/shives"
curl -s "$API/events?limit=3"
curl -s "$API/circular-economy-act?company_type=processor"

# Rate-limit headers
curl -s -o /dev/null -D - "$API/events?limit=1" | grep -i ratelimit
