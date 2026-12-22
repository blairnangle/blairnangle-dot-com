import assert from 'node:assert/strict';
import { globSync, readFileSync, statSync } from 'node:fs';
import { URL } from 'node:url';
import { createProcessor } from '@mdx-js/mdx';
import { load } from 'cheerio';
import matter from 'gray-matter';
import remarkMath from 'remark-math';
import { visit } from 'unist-util-visit';
import { parseStringPromise } from 'xml2js';
import config from '../gatsby-config.mjs';

const { siteUrl } = config.siteMetadata;
const read = (file) => readFileSync(`public/${file}`, 'utf8');
const parser = createProcessor({ remarkPlugins: [remarkMath] });
const posts = new Map();

// Derive the expected URLs independently of Gatsby's queries and generated indexes.
const source = 'src/content/posts/blog';
for (const file of globSync('**/*.{md,mdx}', { cwd: source })) {
  const { data } = matter.read(`${source}/${file}`, { engines: { js: null, javascript: null } });
  if (data.publish !== true) continue;
  const slug = file.replace(/\.mdx?$/, '').replace(/\/index$/, '');
  const url = `${siteUrl}/blog/${slug}/`;
  assert(!posts.has(url), `Duplicate post: ${url}`);
  if (data.updated != null) {
    const updated = new Date(data.updated);
    assert(Number.isFinite(updated.getTime()) && updated >= new Date(data.date), `${url}: invalid revision date`);
    assert(updated <= new Date(), `${url}: revision date in the future`);
    if (!(data.updated instanceof Date)) {
      assert.equal(data.updated, updated.toISOString().slice(0, 10), `${url}: expected updated: "YYYY-MM-DD"`);
    }
  }
  posts.set(url, data);
}
assert(posts.size, 'No published posts found');

function checkIndex(name, actual, expected = [...posts.keys()]) {
  const missing = expected.filter((url) => !actual.includes(url));
  const extra = actual.filter((url) => !expected.includes(url));
  assert(!missing.length && !extra.length, `${name}: missing [${missing}], unexpected [${extra}]`);
  assert.equal(new Set(actual).size, actual.length, `${name}: duplicate URLs`);
}

const pages = globSync('*.jsx', { cwd: 'src/pages' })
  .filter((file) => file !== '404.jsx')
  .map((file) => file === 'index.jsx' ? `${siteUrl}/` : `${siteUrl}/${file.slice(0, -4)}/`);
const urls = [...pages, ...posts.keys()];
async function checkSitemap() {
  const sitemapUrl = `${siteUrl}/sitemap-index.xml`;
  assert(read('robots.txt').includes(`Sitemap: ${sitemapUrl}`), 'Missing sitemap in robots.txt');
  const { sitemapindex } = await parseStringPromise(read('sitemap-index.xml'));
  const locations = [];
  for (const { loc } of sitemapindex.sitemap) {
    assert(loc[0].startsWith(`${siteUrl}/`), `Unexpected sitemap: ${loc[0]}`);
    const { urlset } = await parseStringPromise(read(new URL(loc[0]).pathname.slice(1)));
    for (const entry of urlset.url) {
      const url = entry.loc[0];
      locations.push(url);
      const post = posts.get(url);
      if (post) {
        assert.equal(Date.parse(entry.lastmod?.[0]), new Date(post.updated || post.date).getTime(), `${url}: lastmod`);
      } else if (url === `${siteUrl}/diet/`) {
        const { diet } = JSON.parse(read('page-data/diet/page-data.json')).result.pageContext;
        assert.equal(entry.lastmod?.[0], diet.dateModified, 'Diet sitemap lastmod');
      }
    }
  }
  checkIndex('Sitemap', locations, urls);
}

const documents = new Map(urls.map((url) => [url, load(read(`${url.slice(siteUrl.length + 1)}index.html`))]));
function checkLink(href, from) {
  const target = new URL(href, from);
  if (target.origin !== siteUrl) return;
  const page = documents.get(`${siteUrl}${target.pathname}`);
  if (page) {
    const id = decodeURIComponent(target.hash.slice(1));
    if (id) assert(page('[id]').toArray().some((el) => el.attribs.id === id), `${from}: missing anchor ${href}`);
  } else {
    const file = statSync(`public${decodeURIComponent(target.pathname)}`, { throwIfNoEntry: false });
    assert(file?.isFile(), `${from}: broken internal link ${href}`);
  }
}

function checkPage(url, $) {
  assert($('title').text().trim() && $('meta[name=description]').attr('content'), `${url}: missing metadata`);
  assert.equal($('h1').length, 1, `${url}: expected one h1`);
  assert.equal($('link[rel=canonical]').attr('href'), url, `${url}: canonical URL`);
  for (const [type, file] of [['application/rss+xml', 'rss.xml'], ['application/feed+json', 'feed.json']]) {
    assert.equal($(`link[rel=alternate][type="${type}"]`).attr('href'), `${siteUrl}/${file}`, `${url}: ${file}`);
  }
  $('a[href], img[src]').each((_, el) => checkLink(el.attribs.href ?? el.attribs.src, url));
  const schemas = $('script[type="application/ld+json"]').toArray().map((el) => JSON.parse($(el).text()));
  const post = posts.get(url);
  if (post || url === `${siteUrl}/` || url === `${siteUrl}/blog/`) {
    const publisher = schemas[0]?.publisher;
    assert.equal(publisher?.['@id'], `${siteUrl}/about/#person`, `${url}: publisher`);
    assert.equal((schemas[0].author || publisher)['@type'], 'Person', `${url}: publisher type`);
  }
  if (post) {
    const schema = schemas.find((item) => item['@type'] === 'BlogPosting');
    assert.equal(schema?.mainEntityOfPage, url, `${url}: BlogPosting URL`);
    assert.equal(schema.headline, post.title, `${url}: headline`);
    assert.equal(Date.parse(schema.datePublished), new Date(post.date).getTime(), `${url}: publication date`);
    assert.equal($('meta[property="article:published_time"]').attr('content'), schema.datePublished, `${url}: OG date`);
    const modified = $('meta[property="article:modified_time"]').attr('content');
    assert.equal(modified, schema.dateModified, `${url}: OG modification date`);
    if (post.updated) {
      assert.equal(Date.parse(modified), new Date(post.updated).getTime(), `${url}: modification date`);
    } else {
      assert.equal(modified, undefined, `${url}: unexpected modification date`);
    }
    assert.equal($('link[type="text/markdown"][rel=alternate]').attr('href'), `${url}index.md`, `${url}: Markdown`);
  } else if (url === `${siteUrl}/diet/`) {
    const collection = schemas.find((item) => item['@type'] === 'CollectionPage');
    assert.equal(collection?.url, url, 'Diet collection URL');
    const { diet } = JSON.parse(read('page-data/diet/page-data.json')).result.pageContext;
    const groups = [diet.books.currently_reading, diet.books.finished, diet.articles, diet.films];
    assert.equal(collection.dateModified, diet.dateModified);
    assert.equal(collection.mainEntity.length, groups.length);
    groups.forEach((records, i) => {
      const list = collection.mainEntity[i];
      assert.equal(list['@type'], 'ItemList');
      assert.equal(list.numberOfItems, records.length);
      const links = $('main ul').eq(i).find('li a').toArray().map((el) => el.attribs.href);
      assert.deepEqual(links, records.map((record) => record.url), `Diet list ${i}: HTML links`);
      assert.deepEqual(list.itemListElement.map(({ item }) => item.url), links, `Diet list ${i}: JSON-LD`);
      const dates = records.map((record) => record[['started', 'finished', 'date_read', 'date'][i]]).filter(Boolean);
      assert.deepEqual($('main ul').eq(i).find('time').toArray().map((el) => el.attribs.datetime), dates);
    });
  } else if (url === `${siteUrl}/blog/`) {
    const collection = schemas.find((item) => item['@type'] === 'CollectionPage');
    assert.equal(collection?.url, url, 'Blog collection URL');
    const list = collection.mainEntity;
    assert.equal(list['@type'], 'ItemList');
    assert.equal(list.numberOfItems, posts.size);
    const links = $('main li a').toArray().map((el) => new URL(el.attribs.href, url).href);
    checkIndex('Blog listing', links);
    assert.deepEqual(list.itemListElement, links.map((href, index) => ({
      '@type': 'ListItem', position: index + 1, name: posts.get(href).title, url: href,
    })));
  } else if (url === `${siteUrl}/` || url === `${siteUrl}/about/`) {
    const type = url === `${siteUrl}/` ? 'WebSite' : 'Person';
    assert(schemas.some((item) => item['@type'] === type && item.url === url), `${url}: missing ${type}`);
  }
}

async function checkFeeds() {
  const feed = JSON.parse(read('feed.json'));
  assert.equal(feed.version, 'https://jsonfeed.org/version/1.1');
  assert.equal(feed.feed_url, `${siteUrl}/feed.json`);
  checkIndex('JSON Feed', feed.items.map((item) => item.url));
  const { rss } = await parseStringPromise(read('rss.xml'));
  const items = rss.channel[0].item;
  checkIndex('RSS', items.map((item) => item.link[0]));
  const index = read('llms.txt');
  const links = [...index.matchAll(/^- \[.*?\]\(([^)]+)\)/gm)].map((match) => match[1]);
  checkIndex('llms.txt', links.filter((url) => url.endsWith('.md')), [...posts.keys()].map((url) => `${url}index.md`));
  // The daily diet workflow publishes this endpoint independently of Gatsby.
  const diet = documents.get(`${siteUrl}/diet/`);
  assert.equal(diet('link[rel=alternate][type="application/json"]').attr('href'), '/diet.json');
  assert(links.includes(`${siteUrl}/diet.json`), 'llms.txt: missing diet.json');
  for (const href of links) {
    if (href !== `${siteUrl}/diet.json`) checkLink(href, `${siteUrl}/llms.txt`);
  }

  const articles = [];
  for (const item of feed.items) {
    const { url, content_text: body, content_html: html } = item;
    const post = posts.get(url);
    const entry = items.find((candidate) => candidate.link[0] === url);
    assert.equal(entry.guid[0]._, url.slice(0, -1), `${url}: RSS GUID changed`);
    assert.equal(item.id, url, `${url}: JSON Feed ID`);
    assert.equal(item.title, post.title, `${url}: JSON Feed title`);
    assert.equal(entry.title[0], post.title, `${url}: RSS title`);
    assert.equal(item.date_published, new Date(post.date).toISOString(), `${url}: JSON Feed date`);
    assert.equal(Date.parse(entry.pubDate[0]), Date.parse(item.date_published), `${url}: RSS date`);
    assert(html?.trim() && entry['content:encoded']?.[0] === html, `${url}: missing or inconsistent feed HTML`);
    load(html)('a[href], img[src]').each((_, el) => {
      const href = el.attribs.href ?? el.attribs.src;
      assert(URL.canParse(href), `${url}: relative feed URL ${href}`);
      checkLink(href, url);
    });
    const markdown = read(`${url.slice(siteUrl.length + 1)}index.md`);
    assert(markdown.includes(`Source: <${url}>`) && body?.trim() && markdown.endsWith(`${body}\n`), `${url}: body`);
    articles.push(markdown);
    // Inspect syntax nodes so fenced examples of JSX and imports remain valid.
    visit(parser.parse(body), (node) => {
      assert(!node.type.startsWith('mdx'), `${url}: ${node.type} in Markdown at line ${node.position.start.line}`);
      if (node.url) checkLink(node.url, url);
    });
  }
  assert(read('llms-full.txt') === articles.join('\n---\n\n'), 'llms-full.txt differs from published articles');
}

async function main() {
  await checkSitemap();
  for (const [url, $] of documents) checkPage(url, $);
  await checkFeeds();
  console.log(`Verified ${urls.length} pages and ${posts.size} posts across the sitemap, feeds and Markdown exports.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
