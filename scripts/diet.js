const { AbortSignal } = globalThis;
const { isDeepStrictEqual } = require('node:util');
const { validateList, validateDiet } = require('../src/diet-data');
const sources = require('../src/diet-sources.json');

async function readList(name) {
  const url = sources[name];
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const items = validateList(await response.json(), name);
  const updated = Date.parse(response.headers.get('last-modified'));
  if (!Number.isFinite(updated)) throw new Error(`${url}: missing or invalid Last-Modified`);
  return { items, updated: new Date(updated).toISOString() };
}

async function snapshot() {
  const [reading, finished, articles, films] = await Promise.all([
    readList('currentlyReading'),
    readList('finished'),
    readList('articles'),
    readList('films'),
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

async function publishedDiet({ allowMissing = false } = {}) {
  const response = await fetch('https://blairnangle.com/diet.json', { signal: AbortSignal.timeout(15000) });
  if (allowMissing && response.status === 404) return null;
  if (!response.ok) throw new Error(`diet.json: HTTP ${response.status}`);
  return validateDiet(await response.json());
}

async function publish() {
  const [data, previous] = await Promise.all([snapshot(), publishedDiet({ allowMissing: true })]);
  // Record when a changed collection is published, ignoring source upload timestamps.
  const current = validateDiet({ ...data, dateModified: previous?.dateModified });
  data.dateModified = isDeepStrictEqual(current, previous) ? previous.dateModified : new Date().toISOString();
  console.log(JSON.stringify(data));
}

if (require.main === module) {
  publish().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { publishedDiet, snapshot };
