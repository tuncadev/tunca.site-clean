const crypto = require('node:crypto');

class Upwork {
  constructor(store, env) { this.store = store; this.env = env; this.refreshing = null; }
  get configured() { return !!(this.env.UPWORK_CLIENT_ID && this.env.UPWORK_CLIENT_SECRET); }
  get connected() { return !!this.store.get('upwork.tokens'); }

  begin() {
    if (!this.configured) throw new Error('Add the approved Upwork client ID and secret first.');
    const state = crypto.randomBytes(32).toString('base64url');
    const verifier = crypto.randomBytes(48).toString('base64url');
    this.store.set('upwork.pending', { state, verifier, expires: Date.now() + 600000 });
    const url = new URL('https://www.upwork.com/ab/account-security/oauth2/authorize');
    url.search = new URLSearchParams({ response_type: 'code', client_id: this.env.UPWORK_CLIENT_ID,
      redirect_uri: this.env.UPWORK_REDIRECT_URI, state,
      code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256' }).toString();
    return { state, url: url.href };
  }

  async token(parameters) {
    const response = await fetch('https://www.upwork.com/api/v3/oauth2/token', {
      method: 'POST', signal: AbortSignal.timeout(20000), redirect: 'error',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: this.env.UPWORK_CLIENT_ID,
        client_secret: this.env.UPWORK_CLIENT_SECRET, ...parameters }),
    });
    if (!response.ok) throw new Error('Upwork token request failed. Reconnect and check the approved credentials.');
    const data = await response.json();
    if (!data.access_token) throw new Error('Upwork did not return an access token.');
    const previous = this.store.get('upwork.tokens');
    const old = previous ? this.store.unseal(previous) : {};
    this.store.set('upwork.tokens', this.store.seal({ access_token: data.access_token,
      refresh_token: data.refresh_token || old.refresh_token,
      expires: Date.now() + (Number(data.expires_in) || 86400) * 1000 }));
    return data.access_token;
  }

  async complete(params, cookieState) {
    const pending = this.store.get('upwork.pending');
    if (!pending || pending.expires < Date.now() || !cookieState ||
      params.get('state') !== pending.state || cookieState !== pending.state) {
      throw new Error('This connection request is invalid or expired. Start again from the dashboard.');
    }
    this.store.remove('upwork.pending');
    if (params.has('error')) throw new Error('Upwork authorization was not completed. You can try again from the dashboard.');
    const code = params.get('code');
    if (!code || code.length > 4096) throw new Error('Upwork did not provide a valid authorization code.');
    await this.token({ grant_type: 'authorization_code', code, code_verifier: pending.verifier,
      redirect_uri: this.env.UPWORK_REDIRECT_URI });
    this.store.notify('Upwork connected', 'Your account is connected. Enable a saved search when you are ready.');
  }

  async accessToken() {
    const saved = this.store.get('upwork.tokens');
    if (!saved) throw new Error('Connect your Upwork account first.');
    const token = this.store.unseal(saved);
    if (token.expires > Date.now() + 120000) return token.access_token;
    if (!token.refresh_token) throw new Error('Reconnect Upwork to renew access.');
    if (!this.refreshing) {
      this.refreshing = this.token({ grant_type: 'refresh_token', refresh_token: token.refresh_token })
        .finally(() => { this.refreshing = null; });
    }
    return this.refreshing;
  }

  async search(expression) {
    const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + await this.accessToken() };
    if (this.env.UPWORK_TENANT_ID) headers['X-Upwork-API-TenantId'] = this.env.UPWORK_TENANT_ID;
    const response = await fetch('https://api.upwork.com/graphql', { method: 'POST', headers,
      signal: AbortSignal.timeout(20000), redirect: 'error', body: JSON.stringify({
        query: `query SearchJobs($filter: MarketplaceJobPostingsSearchFilter) {
          marketplaceJobPostingsSearch(marketPlaceJobFilter: $filter, searchType: USER_JOBS_SEARCH,
            sortAttributes: [{ field: RECENCY }]) {
            edges { node { id title description ciphertext } }
          }
        }`, variables: { filter: { searchExpression_eq: expression } },
      }) });
    if (!response.ok) throw new Error('Upwork search is unavailable. Check access and rate limits.');
    const data = await response.json();
    if (data.errors?.length) throw new Error('Upwork rejected the search. Check the expression and API search permissions.');
    const edges = data.data?.marketplaceJobPostingsSearch?.edges;
    if (!Array.isArray(edges)) throw new Error('Upwork returned an unexpected search response.');
    return edges.map(edge => edge.node).filter(job => job?.id && job?.title);
  }
}

module.exports = { Upwork };
