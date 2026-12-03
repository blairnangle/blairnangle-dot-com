const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const { transformSync } = require('@babel/core');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

// Compile only the JSX components loaded by this test, without Gatsby's build.
const previousLoader = require.extensions['.jsx'];
require.extensions['.jsx'] = (module, filename) => {
  const { code } = transformSync(fs.readFileSync(filename, 'utf8'), {
    filename,
    babelrc: false,
    configFile: false,
    presets: ['@babel/preset-react'],
    plugins: ['@babel/plugin-transform-modules-commonjs'],
  });
  module._compile(code, filename);
};
let GoodreadsBooks;
try {
  GoodreadsBooks = require(path.join(__dirname, '../src/components/GoodreadsBooks.jsx')).default;
} finally {
  if (previousLoader) require.extensions['.jsx'] = previousLoader;
  else delete require.extensions['.jsx'];
}

function render(shelf, dates) {
  return renderToStaticMarkup(React.createElement(GoodreadsBooks, {
    shelf,
    bookList: [{ title: 'Book', author: 'Author', url: 'https://www.goodreads.com/book/show/1', ...dates }],
  }));
}

for (const [shelf, field, label] of [
  ['currentlyReading', 'started', 'started on'],
  ['read', 'finished', 'finished on'],
]) {
  test(`${shelf} displays its date when present`, () => {
    assert.ok(render(shelf, { [field]: '2026-10-14' }).includes(`(${label} 2026-10-14)`));
  });

  for (const date of ['', '   ', null, undefined]) {
    test(`${shelf} omits empty date ${JSON.stringify(date)}`, () => {
      const html = render(shelf, { [field]: date });
      assert.ok(!html.includes(label));
      assert.ok(!html.includes('<span'));
      assert.ok(html.includes('Book'));
      assert.ok(html.includes(' by Author'));
    });
  }
}
