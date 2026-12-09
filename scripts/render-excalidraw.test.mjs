import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { URL } from 'node:url';
import test from 'node:test';
import puppeteer from 'puppeteer';
import { prepareTextElements } from './excalidraw-text.mjs';
import { parseExcalidrawScene } from './excalidraw-scene.mjs';

const postDir = new URL('../src/content/posts/blog/hyperloglog/', import.meta.url);

test('hash source is a plain JSON scene with a generated SVG', async () => {
  const raw = await readFile(new URL('hash.excalidraw', postDir), 'utf8');
  const scene = parseExcalidrawScene(raw, 'hash.excalidraw');
  assert.ok(scene.elements.some((element) => element.text === 'hash fn'));
  const svg = await readFile(new URL('hash.excalidraw.svg', postDir), 'utf8');
  assert.match(svg, /hash fn/);
  assert.doesNotMatch(svg, /NaN|Infinity/);
  const post = await readFile(new URL('index.mdx', postDir), 'utf8');
  assert.match(
    post,
    /<div className="excalidraw-diagram excalidraw-diagram--full-width">\s*<Hash \/>\s*<\/div>/,
  );
});

test('invalid diagram sources produce actionable errors instead of being skipped', () => {
  assert.throws(
    () => parseExcalidrawScene('---\nexcalidraw-plugin: parsed\n---\n```compressed-json\nabc\n```', 'hash.excalidraw'),
    /hash\.excalidraw: expected plain JSON.*renaming a Markdown file is not enough/,
  );
  for (const raw of ['null', '{}', '{"type":"excalidraw","elements":{}}']) {
    assert.throws(() => parseExcalidrawScene(raw, 'bad.excalidraw'), /expected an Excalidraw scene/);
  }
});

test('rank diagram has valid coordinates and responsive styling', async () => {
  const svg = await readFile(new URL('rank.excalidraw.svg', postDir), 'utf8');
  const post = await readFile(new URL('index.mdx', postDir), 'utf8');
  assert.doesNotMatch(svg, /NaN|Infinity/);
  assert.match(svg, /font-family="Cascadia, Segoe UI Emoji, monospace"/);
  assert.match(post, /<div className="excalidraw-diagram">\s*<Rank\s*\/>\s*<\/div>/);
  assert.ok(post.indexOf('<Rank />') > post.indexOf('### Per-bucket rank'));
});

test('bucketing section no longer includes a separate diagram', async () => {
  const post = await readFile(new URL('index.mdx', postDir), 'utf8');
  assert.doesNotMatch(post, /<Buckets|buckets\.excalidraw/);
});

test('rank updates show both a larger incoming rank and an unchanged bucket', async () => {
  const post = await readFile(new URL('index.mdx', postDir), 'utf8');
  const scene = parseExcalidrawScene(
    await readFile(new URL('rank-updates.excalidraw', postDir), 'utf8'), 'rank-updates',
  );
  const elements = new Map(scene.elements.map((element) => [element.id, element]));
  const previous = parseExcalidrawScene(
    await readFile(new URL('rank.excalidraw', postDir), 'utf8'), 'rank',
  );
  const priorRanks = previous.elements.filter((element) => element.type === 'text' && element.y === 340);
  for (const [bucket, user, stored, incoming, result] of [[0, 'user_425', 5, 6, 6], [9, 'user_202', 1, 1, 1]]) {
    assert.equal(elements.get(`user-${bucket}`).text, user);
    assert.equal(elements.get(`stored-${bucket}`).text, String(stored));
    assert.equal(Number(priorRanks[bucket].text), stored);
    assert.equal(elements.get(`incoming-rank-${bucket}`).text, `incoming rank = ${incoming}`);
    assert.equal(elements.get(`result-${bucket}`).text, String(result));
    assert.equal(result, Math.max(stored, incoming));
    assert.equal(parseInt(elements.get(`prefix-${bucket}`).text, 2), bucket);
    const suffix = elements.get(`suffix-${bucket}`).text;
    assert.equal(suffix.indexOf('1') + 1, incoming);
  }
  const svg = await readFile(new URL('rank-updates.excalidraw.svg', postDir), 'utf8');
  assert.doesNotMatch(svg, /NaN|Infinity/);
  assert.ok(post.includes('<RankUpdates />'));
  assert.doesNotMatch(post, /SketchTwoValues|sketch-two-values/);
  assert.ok(post.includes('<RankNoise />'));
  const noise = parseExcalidrawScene(
    await readFile(new URL('rank-noise.excalidraw', postDir), 'utf8'), 'rank-noise',
  );
  assert.ok(noise.elements.some((element) => element.text === 'rank = 1  ->  estimate = 2'));
  assert.ok(noise.elements.some((element) => element.text === 'rank = 5  ->  estimate = 32'));
  const noiseSvg = await readFile(new URL('rank-noise.excalidraw.svg', postDir), 'utf8');
  assert.doesNotMatch(noiseSvg, /NaN|Infinity/);
});

test('completed sketch shows 16 maximum ranks in the Sketch section', async () => {
  const post = await readFile(new URL('index.mdx', postDir), 'utf8');
  const section = post.slice(post.indexOf('### Sketch'), post.indexOf('### Processing the sketch'));
  assert.ok(section.includes('<SketchManyValues />'));
  const many = parseExcalidrawScene(
    await readFile(new URL('sketch-many-values.excalidraw', postDir), 'utf8'), 'sketch-many-values',
  );
  assert.equal(many.elements.filter((element) => element.type === 'rectangle').length, 16);
  const manyRanks = many.elements.filter((element) => element.id.startsWith('rank-'));
  assert.equal(manyRanks.length, 16);
  assert.ok(manyRanks.every((element) => Number.isInteger(Number(element.text)) && Number(element.text) > 0));
  const manySvg = await readFile(new URL('sketch-many-values.excalidraw.svg', postDir), 'utf8');
  assert.doesNotMatch(manySvg, /NaN|Infinity|\(illustrative\)|rank_store|bucket_count/);
});

test('bucket estimates diagram matches 2^rank from the sketch under Processing the sketch', async () => {
  const post = await readFile(new URL('index.mdx', postDir), 'utf8');
  const processing = post.slice(post.indexOf('### Processing the sketch'), post.indexOf('### Performance'));
  assert.ok(processing.includes('<BucketEstimates />'));
  const sketch = parseExcalidrawScene(
    await readFile(new URL('sketch-many-values.excalidraw', postDir), 'utf8'), 'sketch-many-values',
  );
  const estimates = parseExcalidrawScene(
    await readFile(new URL('bucket-estimates.excalidraw', postDir), 'utf8'), 'bucket-estimates',
  );
  assert.equal(estimates.elements.filter((element) => element.type === 'rectangle').length, 16);
  for (let i = 0; i < 16; i += 1) {
    const rank = Number(sketch.elements.find((element) => element.id === `rank-${i}`).text);
    const estimate = Number(estimates.elements.find((element) => element.id === `estimate-${i}`).text);
    assert.equal(estimate, 2 ** rank);
  }
  const svg = await readFile(new URL('bucket-estimates.excalidraw.svg', postDir), 'utf8');
  assert.doesNotMatch(svg, /NaN|Infinity/);
  assert.ok(processing.includes('<HarmonicVsArithmetic />'));
  const comparison = parseExcalidrawScene(
    await readFile(new URL('harmonic-vs-arithmetic.excalidraw', postDir), 'utf8'),
    'harmonic-vs-arithmetic',
  );
  assert.ok(comparison.elements.some((element) => element.text === '268'));
  assert.ok(comparison.elements.some((element) => element.text === '~21'));
  const comparisonSvg = await readFile(new URL('harmonic-vs-arithmetic.excalidraw.svg', postDir), 'utf8');
  assert.doesNotMatch(comparisonSvg, /NaN|Infinity/);
});

test('user ids are unquoted in diagram sources and generated SVGs', async () => {
  for (const name of ['hash', 'rank']) {
    const scene = parseExcalidrawScene(
      await readFile(new URL(`${name}.excalidraw`, postDir), 'utf8'), name,
    );
    const svg = await readFile(new URL(`${name}.excalidraw.svg`, postDir), 'utf8');
    for (const user of ['user_42', 'user_43']) {
      assert.ok(scene.elements.some((element) => element.text === user));
      assert.ok(scene.elements.every((element) => ![element.text, element.originalText, element.rawText]
        .includes(`"${user}"`)));
      assert.ok(svg.includes(`>${user}</text>`));
    }
  }
});

test('modern text gets finite baselines without changing scene geometry', async () => {
  const browser = await puppeteer.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const scene = JSON.parse(await readFile(new URL('rank.excalidraw', postDir), 'utf8'));
    const prepared = await page.evaluate(prepareTextElements, scene.elements);
    assert.equal(prepared.length, scene.elements.length);
    prepared.forEach((element, index) => {
      const original = scene.elements[index];
      if (element.type === 'text') {
        assert.ok(Number.isFinite(element.baseline));
        assert.ok(element.baseline > 0 && element.baseline <= element.height);
        assert.deepEqual(element, { ...original, baseline: element.baseline });
      } else {
        assert.deepEqual(element, original);
      }
    });

    const text = scene.elements.find((element) => element.type === 'text');
    const inputs = [
      { ...text, baseline: 18 },
      { ...text, text: 'first\nsecond', height: text.height * 2 },
      text,
    ];
    const [legacy, multiline, single] = await page.evaluate(prepareTextElements, inputs);
    assert.deepEqual(legacy, inputs[0]);
    assert.equal(multiline.baseline - single.baseline, text.height);
  } finally {
    await browser.close();
  }
});
