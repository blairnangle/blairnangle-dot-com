import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { URL, pathToFileURL } from 'node:url';
import { load } from 'cheerio';
import config from '../gatsby-config.mjs';

const { siteUrl } = config.siteMetadata;
const key = '615e432317cd44e08c32c13b51f191b9';
const keyLocation = `${siteUrl}/${key}.txt`;

// Ignore Gatsby bundle names, generated CSS classes and other build-only churn.
export function content(html) {
  const $ = load(html);
  const schema = $('script[type="application/ld+json"]').text();
  $('main script, main style').remove();
  $('main [class], main [style]').removeAttr('class').removeAttr('style');
  return JSON.stringify([
    $('title').text(), $('meta[name=description]').attr('content'), $('main').html(),
    schema,
  ]);
}

export async function compare() {
  const index = load(readFileSync('public/sitemap-index.xml'), { xmlMode: true });
  const changed = [];
  for (const loc of index('loc').toArray()) {
    const file = new URL(index(loc).text()).pathname;
    const sitemap = load(readFileSync(`public${file}`), { xmlMode: true });
    for (const entry of sitemap('loc').toArray()) {
      const url = new URL(sitemap(entry).text());
      if (url.origin !== siteUrl || !url.pathname.endsWith('/')) throw new Error(`Unexpected page: ${url}`);
      const local = readFileSync(`public${url.pathname}index.html`, 'utf8');
      try {
        const live = await fetch(url, {
          headers: { Accept: 'text/html' },
          redirect: 'manual',
          signal: globalThis.AbortSignal.timeout(10000),
        });
        if (live.status === 404 || (live.ok && content(await live.text()) !== content(local))) {
          changed.push(url.href);
        } else if (!live.ok) {
          console.warn(`Skipping ${url}: HTTP ${live.status}`);
        }
      } catch (error) {
        console.warn(`Skipping ${url}: ${error.message}`);
      }
    }
  }
  return changed;
}

export async function submit(urlList) {
  if (!urlList.length) return;
  if (urlList.some((url) => new URL(url).origin !== siteUrl)) throw new Error('Unexpected IndexNow origin');
  const response = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: new URL(siteUrl).hostname, key, keyLocation, urlList }),
    signal: globalThis.AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`IndexNow returned HTTP ${response.status}`);
  console.log(`IndexNow HTTP ${response.status}: ${urlList.join(', ')}`);
}

async function main() {
  const [, , command, file] = process.argv;
  if (command === 'compare') {
    if (readFileSync(`public/${key}.txt`, 'utf8').trim() !== key) throw new Error('Invalid IndexNow key file');
    const changed = await compare();
    console.log('New or changed pages:', changed);
    writeFileSync(file, JSON.stringify(changed));
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed.length > 0}\n`);
  } else if (command === 'submit') {
    await submit(JSON.parse(readFileSync(file, 'utf8')));
  } else {
    throw new Error('Expected compare or submit and a JSON file path');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
