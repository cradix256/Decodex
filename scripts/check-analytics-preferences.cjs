const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { root, sitemapRoutes, pageFile } = require('./site-release.cjs');
const source = fs.readFileSync(path.join(root, 'analytics-preferences.js'), 'utf8');
const key = 'decodex-analytics-excluded';
const disabled = 'ga-disable-G-XVJFGV14XL';

function run(url, {
  store = new Map(), jar = new Map(), blocked = false, cookiesBlocked = false,
  loadAnalytics = true, showSettings = false
} = {}) {
  const tags = [];
  const windowEvents = {};
  const documentEvents = {};
  const preference = { dataset: { excluded: 'Excluded', included: 'Included' } };
  const buttons = ['exclude', 'allow'].map(choice => ({
    dataset: { analyticsChoice: choice },
    setAttribute(name, value) { this[name] = value; },
    addEventListener(_name, handler) { this.click = handler; }
  }));
  const settings = {
    querySelector: () => preference,
    querySelectorAll: () => buttons
  };
  let writes = 0;
  const window = { addEventListener: (name, handler) => { windowEvents[name] = handler; } };
  const document = {
    currentScript: { hasAttribute: name => loadAnalytics && name === 'data-google-analytics' },
    readyState: 'complete',
    visibilityState: 'visible',
    querySelector: () => showSettings ? settings : null,
    addEventListener: (name, handler) => { documentEvents[name] = handler; },
    createElement: () => ({}),
    head: { append: tag => tags.push(tag) }
  };
  Object.defineProperty(document, 'cookie', {
    get: () => {
      if (cookiesBlocked) throw Error();
      return [...jar].map(([name, value]) => name + '=' + value).join('; ');
    },
    set: line => {
      if (cookiesBlocked) throw Error();
      writes++;
      const [pair, ...attributes] = line.split(';');
      const [name, value] = pair.split('=');
      if (attributes.some(attribute => attribute.trim() === 'Max-Age=0')) jar.delete(name);
      else jar.set(name, value);
    }
  });
  const existingHistoryState = { test: true };
  const context = {
    URL, window, location: new URL(url), document,
    localStorage: {
      getItem(name) { if (blocked) throw Error(); return store.get(name) ?? null; },
      setItem(name, value) { if (blocked) throw Error(); writes++; store.set(name, value); }
    },
    history: {
      state: existingHistoryState,
      replaceState(state, _title, value) {
        assert.equal(state, existingHistoryState);
        context.cleanUrl = value;
      }
    }
  };
  vm.runInNewContext(source, context);
  return {
    ...context, tags, buttons, windowEvents, documentEvents, store, jar,
    get status() { return preference.textContent; },
    get writes() { return writes; }
  };
}

const normal = run('https://decodex.fyi/ko/');
assert.equal(normal.window.decodexAnalyticsExcluded, false);
assert.equal(normal.tags.length, 1);
assert.match(normal.tags[0].src, /www\.googletagmanager\.com\/gtag\/js\?id=G-XVJFGV14XL$/);
assert.equal(normal.window.dataLayer[1][0], 'config');

const persisted = new Map([[key, '1']]);
const excludedCookie = new Map([[key, '1']]);
const legacyAllow = run('https://decodex.fyi/ko/?analytics=on&example=unicode#converter', {
  store: persisted, jar: excludedCookie
});
assert.equal(legacyAllow.cleanUrl, '/ko/?example=unicode#converter');
assert.equal(legacyAllow.window[disabled], true);
assert.equal(legacyAllow.window.gtag, undefined);
assert.equal(legacyAllow.tags.length, 0);
assert.equal(legacyAllow.writes, 0);
assert.equal(persisted.get(key), '1');
assert.equal(excludedCookie.get(key), '1');

const legacyExclude = run('https://decodex.fyi/?analytics=off');
assert.equal(legacyExclude.cleanUrl, '/');
assert.equal(legacyExclude.window[disabled], false);
assert.equal(legacyExclude.tags.length, 1);
assert.equal(legacyExclude.writes, 0);
assert.equal(run('https://www.decodex.fyi/fr/?analytics=on', { jar: excludedCookie, blocked: true }).tags.length, 0);

const controls = { loadAnalytics: false, showSettings: true };
const settings = run('https://decodex.fyi/ko/privacy.html', controls);
const opened = run('https://decodex.fyi/ja/', { store: settings.store, jar: settings.jar });
assert.equal(settings.status, 'Included');
assert.equal(settings.buttons[1]['aria-pressed'], 'true');
settings.buttons[0].click({ isTrusted: false });
assert.equal(settings.writes, 0);
settings.buttons[0].click({ isTrusted: true });
assert.equal(settings.status, 'Excluded');
assert.equal(settings.buttons[0]['aria-pressed'], 'true');
assert.equal(settings.store.get(key), '1');
assert.equal(settings.jar.get(key), '1');
assert.equal(run('https://www.decodex.fyi/', {
  store: new Map([[key, '0']]), jar: settings.jar
}).tags.length, 0, 'A shared exclusion cookie must take precedence over an older local allow');
assert.equal(settings.tags.length, 0, 'Preference controls must stay unmeasured');
assert.equal(opened.window[disabled], false);
opened.windowEvents.storage({ key: 'theme' });
assert.equal(opened.window[disabled], false);
opened.windowEvents.storage({ key });
assert.equal(opened.window[disabled], true);
assert.equal(run('https://decodex.fyi/fr/', { store: settings.store }).tags.length, 0);
assert.equal(run('https://decodex.fyi/fr/', { jar: settings.jar, blocked: true }).tags.length, 0);
settings.buttons[1].click({ isTrusted: true });
assert.equal(settings.status, 'Included');
assert.equal(settings.store.get(key), '0');
assert.equal(settings.jar.has(key), false);
assert.equal(settings.tags.length, 0);
opened.documentEvents.visibilitychange();
assert.equal(opened.window[disabled], false);
assert.equal(opened.tags.length, 1, 'Refreshing preference must not add an analytics tag');

const owner = run('https://decodex.fyi/analytics-settings.html?analytics=on', {
  ...controls, jar: excludedCookie, blocked: true
});
assert.equal(owner.status, 'Excluded');
owner.buttons[1].click({ isTrusted: true });
assert.equal(owner.status, 'Included');
assert.equal(excludedCookie.has(key), false);
assert.equal(owner.tags.length, 0);
const inaccessible = { blocked: true, cookiesBlocked: true };
assert.equal(run('https://decodex.fyi/', inaccessible).tags.length, 0);
const blocked = run('https://decodex.fyi/privacy.html', { ...controls, ...inaccessible });
assert.equal(blocked.status, 'Excluded');
blocked.buttons[1].click({ isTrusted: true });
blocked.windowEvents.pageshow();
assert.equal(blocked.status, 'Included', 'Keep the current setting when the browser disables persistence');
assert.equal(blocked.tags.length, 0);

const routes = sitemapRoutes(root);
let policies = 0;
for (const route of routes) {
  const html = fs.readFileSync(path.join(root, pageFile(route)), 'utf8');
  assert.equal((html.match(/src="\/analytics-preferences\.js[^"]*"/g) || []).length, 1, route);
  assert.doesNotMatch(html, /www\.googletagmanager\.com\/gtag\/js|gtag\('config'/, route);
  if (route.endsWith('/privacy.html')) {
    assert.equal((html.match(/data-analytics-settings/g) || []).length, 1, route);
    assert.doesNotMatch(html, /data-google-analytics|href="\?analytics=/, route);
    assert.match(html, /<button type="button"[^>]* data-analytics-choice="exclude"/, route);
    assert.match(html, /<button type="button"[^>]* data-analytics-choice="allow"/, route);
    policies++;
  } else {
    assert.equal((html.match(/src="\/analytics-preferences\.js[^"]*" data-google-analytics/g) || []).length, 1, route);
  }
}
const ownerPage = fs.readFileSync(path.join(root, 'analytics-settings.html'), 'utf8');
assert.doesNotMatch(ownerPage, /data-google-analytics|href="\?analytics=/);
assert.match(ownerPage, /data-analytics-choice="exclude"/);
assert.match(ownerPage, /data-analytics-choice="allow"/);
console.log('PASS explicit and synchronized analytics preferences, safe legacy links, and ' + policies + ' unmeasured settings pages across ' + routes.length + ' pages');
