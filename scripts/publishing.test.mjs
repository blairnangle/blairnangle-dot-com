import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { URL } from 'node:url';
import { modificationDate, needsBuild, publishedDiet } from './diet.js';
import { compare, content, submit } from './indexnow.mjs';

const { Response } = globalThis;
const lists = { books: { currently_reading: [], finished: [] }, articles: [], films: [] };
const modified = '2026-12-22T10:52:21.000Z';

test('seed legacy dates once and ignore source timestamps on subsequent refreshes', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json(lists, {
    headers: { 'Last-Modified': new Date(modified).toUTCString() },
  }));
  const previous = await publishedDiet();
  assert.equal(previous.dateModified, modified);
  assert.equal(modificationDate({ ...lists, updated: { articles: 'later' } }, previous), modified);
  const article = { title: 'New', url: 'https://example.com/', date_read: '2026-12-22' };
  assert.notEqual(modificationDate({ ...lists, articles: [article] }, previous), modified);
});

test('rebuild only when the static snapshot is stale or unavailable', async (t) => {
  const diet = { ...lists, dateModified: modified };
  const mock = t.mock.method(globalThis, 'fetch', async () => Response.json({ result: { pageContext: { diet } } }));
  assert.equal(await needsBuild(diet), false);
  assert.equal(await needsBuild({ ...diet, dateModified: '2026-12-23T00:00:00Z' }), true);
  mock.mock.mockImplementation(async () => Response.error());
  assert.equal(await needsBuild(diet), true);
});

test('ignore generated classes and bundles, but detect text and structured data changes', () => {
  const page = '<main><p class="old">Book</p></main><script src="old.js"></script>';
  assert.equal(content(page), content(page.replaceAll('old', 'new')));
  assert.notEqual(content(page), content(page.replace('Book', 'Film')));
  assert.notEqual(content(page), content(`${page}<script type="application/ld+json">{}</script>`));
});

test('compare the built sitemap and submit only new or changed pages with the published key', async (t) => {
  const mock = t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.pathname === '/about/') return new Response('', { status: 404 });
    if (url.pathname === '/diet/') return new Response('<main>Previous snapshot</main>');
    return new Response(readFileSync(`public${url.pathname}index.html`));
  });
  const changed = await compare();
  assert.deepEqual(changed.sort(), ['https://blairnangle.com/about/', 'https://blairnangle.com/diet/']);
  mock.mock.resetCalls();
  await submit([]);
  assert.equal(mock.mock.callCount(), 0);
  mock.mock.mockImplementation(async (endpoint, options) => {
    assert.equal(endpoint, 'https://api.indexnow.org/indexnow');
    assert.equal(options.method, 'POST');
    const { key, keyLocation, host, urlList } = JSON.parse(options.body);
    assert.equal(host, 'blairnangle.com');
    assert.equal(keyLocation, `https://${host}/${key}.txt`);
    assert.equal(readFileSync(`public${new URL(keyLocation).pathname}`, 'utf8').trim(), key);
    assert.deepEqual(urlList, changed);
    return new Response('', { status: 202 });
  });
  await submit(changed);
  assert.equal(mock.mock.callCount(), 1);
  mock.mock.mockImplementation(async () => new Response('', { status: 429 }));
  await assert.rejects(submit(changed), /429/);
});
