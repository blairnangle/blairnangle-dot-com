const { AbortSignal } = globalThis;
const { isDeepStrictEqual } = require('node:util');
const { appendFileSync } = require('node:fs');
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
  const diet = validateDiet(await response.json());
  // Only legacy snapshots lack a content timestamp. Use the existing object's
  // publication time once, never the time of an unrelated website build.
  if (!diet.dateModified) {
    const modified = Date.parse(response.headers.get('last-modified'));
    if (!Number.isFinite(modified)) throw new Error('Missing diet snapshot Last-Modified');
    diet.dateModified = new Date(modified).toISOString();
  }
  return diet;
}

function modificationDate(data, previous) {
  const current = validateDiet({ ...data, dateModified: previous?.dateModified });
  return isDeepStrictEqual(current, previous) ? previous.dateModified : new Date().toISOString();
}

async function needsBuild(data) {
  // Compare with deployed page data so a failed build is retried on the next run.
  try {
    const response = await fetch('https://blairnangle.com/page-data/diet/page-data.json', {
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) return true;
    const deployed = (await response.json()).result.pageContext.diet;
    return !isDeepStrictEqual(validateDiet(data), validateDiet(deployed));
  } catch {
    return true;
  }
}

async function publish() {
  const [data, previous] = await Promise.all([snapshot(), publishedDiet({ allowMissing: true })]);
  data.dateModified = modificationDate(data, previous);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `rebuild=${await needsBuild(data)}\n`);
  }
  console.log(JSON.stringify(data));
}

if (require.main === module) {
  publish().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}

module.exports = { publishedDiet, snapshot, modificationDate, needsBuild };
