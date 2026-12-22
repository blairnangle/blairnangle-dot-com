import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { URL } from 'node:url';
import { runInNewContext } from 'node:vm';

// Exercise the exact standalone handlers Terraform sends to CloudFront.
function handler(file) {
  const code = readFileSync(new URL(file, import.meta.url), 'utf8');
  return runInNewContext(`${code}\nhandler`);
}

const request = handler('article-request.js');
const response = handler('article-response.js');
const article = '/blog/hyperloglog/';

test('HTML remains the default for browsers, wildcards and unsupported formats', () => {
  for (const value of [
    '', '*/*', 'text/*', 'application/json', 'text/html,application/xhtml+xml,*/*;q=0.8',
    'text/markdown, text/html', 'text/markdown;q=0.8, */*', 'text/markdown;q=0, */*',
    'text/markdown;q=invalid', 'text/markdown;q=0.7, text/html;q=0.8',
  ]) {
    const headers = value ? { accept: { value } } : {};
    assert.equal(request({ request: { uri: article, headers } }).uri, article, value);
  }
});

test('explicit Markdown preferences use one distinct cache key for GET and HEAD', () => {
  for (const value of [
    'text/markdown', 'text/markdown, */*', 'Text/Markdown; charset=utf-8; Q=0.9, text/html;q=0.2',
    'text/html;q=0, */*, text/markdown;q=0.5', 'text/markdown;q=0.5, text/*;q=0.1, */*',
  ]) {
    const headers = { accept: { value } };
    for (const method of ['GET', 'HEAD']) {
      const result = request({ request: { uri: article, method, headers, querystring: { x: { value: '1' } } } });
      assert.equal(result.uri, `${article}index.md`, value);
      assert.equal(result.querystring.x.value, '1');
    }
  }
});

test('multiple Accept lines are considered together', () => {
  const multiValue = [{ value: 'text/html;q=0.2' }, { value: 'text/markdown' }];
  const headers = { accept: { value: multiValue[0].value, multiValue } };
  assert.equal(request({ request: { uri: article, headers } }).uri, `${article}index.md`);
});

test('Vary preserves existing fields without duplicating Accept', () => {
  for (const [value, expected] of [
    ['', 'Accept'], ['Accept-Encoding', 'Accept-Encoding, Accept'], ['Origin, accept', 'Origin, accept'], ['*', '*'],
  ]) {
    const headers = value ? { vary: { value } } : {};
    assert.equal(response({ response: { headers } }).headers.vary.value, expected);
  }
});
