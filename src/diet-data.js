const { URL } = globalThis;

const fields = {
  currentlyReading: ['author', 'started'],
  finished: ['author', 'finished'],
  articles: ['date_read'],
  films: ['film_year', 'date'],
};

function validateList(records, name) {
  if (!Array.isArray(records)) throw new Error(`${name}: expected a list`);
  const keys = ['title', 'url', ...fields[name]];
  return records.map((record, index) => {
    if (!keys.every((key) => typeof record?.[key] === 'string') || !record.title.trim()
      || !/^https?:\/\//i.test(record.url) || !new URL(record.url).hostname) {
      throw new Error(`${name}: invalid entry at index ${index}`);
    }
    return Object.fromEntries(keys.map((key) => [key, record[key]]));
  });
}

function validateDiet(data) {
  if (data.dateModified != null && !Number.isFinite(Date.parse(data.dateModified))) {
    throw new Error('Invalid diet modification date');
  }
  return {
    books: {
      currently_reading: validateList(data.books.currently_reading, 'currentlyReading'),
      finished: validateList(data.books.finished, 'finished'),
    },
    articles: validateList(data.articles, 'articles'),
    films: validateList(data.films, 'films'),
    dateModified: data.dateModified || undefined,
  };
}

module.exports = { validateList, validateDiet };
