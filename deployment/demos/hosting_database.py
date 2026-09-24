"""Scoped database lifecycle for the Citymody hosting API."""
import json
import os
import re
import time
import urllib.parse
import urllib.request


class HostingDatabase:
    def __init__(self, config):
        self.config = config
        if str(config['accountId']) != '487653' or config['prefix'] != 'citymody_td':
            raise ValueError('Unexpected demo hosting account or namespace')

    def call(self, method, **params):
        request = urllib.request.Request(
            'https://adm.tools/action/hosting/mysql/dbinterface/' + method + '/',
            data=urllib.parse.urlencode(params).encode(),
            headers={'Authorization': 'Bearer ' + self.config['hostingToken']})
        try:
            with urllib.request.urlopen(request, timeout=45) as response:
                result = json.load(response)
        except Exception:
            error = RuntimeError('Hosting database request unavailable')
            error.demo_code = 'hosting-' + method.replace('_', '-') + '-unavailable'
            raise error from None
        if result.get('result') is not True:
            error = RuntimeError('Hosting database operation rejected')
            error.demo_code = 'hosting-' + method.replace('_', '-') + '-rejected'
            raise error
        return result.get('response', {})

    def find(self, name):
        if not re.fullmatch(r'citymody_td[a-f0-9]{16}', name):
            raise ValueError('Invalid demo database name')
        rows = self.call('load', account_id=self.config['accountId'])['list']
        rows = rows.values() if isinstance(rows, dict) else rows
        matches = [row for row in rows if row['name'] == name]
        if len(matches) > 1:
            raise RuntimeError('Ambiguous demo database')
        return matches[0] if matches else None

    def assert_available(self, name):
        if self.find(name):
            raise ValueError('Database already exists')

    def create(self, instance, name, password):
        # Durable intent follows the collision check, before any provider mutation.
        # Cleanup can recover a successful request whose response was lost.
        marker = instance / '.hosting-database.json'
        with marker.open('x') as out:
            os.chmod(str(marker), 0o600)
            json.dump({'name': name, 'account': self.config['accountId']}, out)
        # The API adds the account prefix and accepts only an alphanumeric suffix.
        self.call('create', account_id=self.config['accountId'], name=name[len('citymody_'):],
                  collation_id='8', create_user='1')
        row = self.find(name)
        users = row.get('users', []) if row else []
        if len(users) != 1 or users[0]['login'] != name or row['server'] != self.config['host']:
            raise RuntimeError('Unexpected provisioned database identity')
        self.call('user_password', mysql_user_id=users[0]['id'], password=password)
        # Provider configuration is asynchronous; wait without running application probes.
        time.sleep(5)

    def destroy(self, instance, name):
        marker = instance / '.hosting-database.json'
        if not marker.exists():
            return
        if marker.is_symlink() or json.loads(marker.read_text()) != {
                'name': name, 'account': self.config['accountId']}:
            raise ValueError('Invalid database ownership record')
        row = self.find(name)
        if not row:
            return
        for user in row.get('users', []):
            if user['login'] != name:
                raise ValueError('Unexpected database user; refusing deletion')
        for user in row.get('users', []):
            self.call('user_delete', db_id=row['id'], mysql_user_id=user['id'])
        self.call('delete', db_id=row['id'])
        if self.find(name):
            raise RuntimeError('Database deletion not yet confirmed')
