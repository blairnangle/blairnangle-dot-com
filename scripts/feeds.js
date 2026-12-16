const fs = require('node:fs/promises');
const { micromark } = require('micromark');
const { math, mathHtml } = require('micromark-extension-math');
const RSS = require('rss');

exports.writeFeeds = async ({ siteUrl, title, description, author }, articles) => {
  const rss = new RSS({
    title,
    description,
    site_url: siteUrl,
    feed_url: `${siteUrl}/rss.xml`,
    language: 'en',
    generator: 'GatsbyJS',
  });

  const items = articles.map((post) => {
    // MathML works without the site's KaTeX stylesheet and includes the TeX source.
    const html = micromark(post.body, {
      extensions: [math()],
      htmlExtensions: [mathHtml({ output: 'mathml' })],
    });
    rss.item({
      title: post.title,
      description: post.excerpt,
      date: post.date,
      url: post.url,
      // Keep the original slashless GUIDs so readers don't re-import old posts.
      guid: post.url.replace(/\/$/, ''),
      custom_elements: [{ 'content:encoded': { _cdata: html } }],
    });
    return {
      id: post.url,
      url: post.url,
      title: post.title,
      summary: post.excerpt,
      date_published: new Date(post.date).toISOString(),
      content_html: html,
      content_text: post.body,
    };
  });

  const json = {
    version: 'https://jsonfeed.org/version/1.1',
    title,
    description,
    home_page_url: `${siteUrl}/`,
    feed_url: `${siteUrl}/feed.json`,
    language: 'en',
    authors: [{ name: author.name, url: `${siteUrl}/about/` }],
    items,
  };
  await Promise.all([
    fs.writeFile('public/rss.xml', rss.xml()),
    fs.writeFile('public/feed.json', JSON.stringify(json)),
  ]);
};
