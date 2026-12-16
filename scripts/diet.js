const { AbortSignal } = globalThis;
const { URL } = require('node:url');
const sources = require('../src/diet-sources.json');

async function readList(url, fields) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const records = await response.json();
  if (!Array.isArray(records)) throw new Error(`${url}: expected a list`);

  // Publish only the fields shown on /diet/. Goodreads dates can be partial or empty.
  const items = records.map((record, index) => {
    const keys = ['title', 'url', ...fields];
    if (!keys.every((key) => typeof record?.[key] === 'string') || !record.title.trim()
      || !URL.canParse(record.url) || !['http:', 'https:'].includes(new URL(record.url).protocol)) {
      throw new Error(`${url}: invalid entry at index ${index}`);
    }
    return Object.fromEntries(keys.map((key) => [key, record[key]]));
  });
  const updated = Date.parse(response.headers.get('last-modified'));
  if (!Number.isFinite(updated)) throw new Error(`${url}: missing or invalid Last-Modified`);
  return { items, updated: new Date(updated).toISOString() };
}

async function snapshot() {
  const [reading, finished, articles, films] = await Promise.all([
    readList(sources.currentlyReading, ['author', 'started']),
    readList(sources.finished, ['author', 'finished']),
    readList(sources.articles, ['date_read']),
    readList(sources.films, ['film_year', 'date']),
  ]);
  return {
    author: 'Blair Nangle',
    url: 'https://blairnangle.com/diet/',
    updated: {
      currently_reading: reading.updated,
      finished: finished.updated,
      articles: articles.updated,
      films: films.updated,
    },
    books: { currently_reading: reading.items, finished: finished.items },
    articles: articles.items,
    films: films.items,
  };
}

snapshot().then((data) => console.log(JSON.stringify(data))).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
