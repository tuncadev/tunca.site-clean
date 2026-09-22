"""Restart only the existing managed Node application for tunca.site."""
import json
import os
import urllib.parse
import urllib.request

request = urllib.request.Request(
    'https://adm.tools/action/hosting/account/nodejs/reload/',
    data=urllib.parse.urlencode({'host_id': '3417442'}).encode(),
    headers={'Authorization': 'Bearer ' + os.environ['HOSTING_API_TOKEN']},
)
with urllib.request.urlopen(request, timeout=30) as response:
    result = json.load(response)
if not result.get('result'):
    raise SystemExit('Hosting provider did not confirm the tunca.site reload.')
print('Hosting provider accepted the tunca.site reload.')
