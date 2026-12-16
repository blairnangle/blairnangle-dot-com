const fs = require('node:fs/promises');
const path = require('node:path');
const { URL } = require('node:url');
const { visit } = require('unist-util-visit');

const escapeLabel = (text) => text.replace(/[\\[\]]/g, '\\$&');

// Edit only MDX syntax and relative destinations. Keep prose, code fences and TeX verbatim.
async function articleBody(post, parser, url, directory) {
  const { body } = post;
  const tree = parser.parse(body);
  const diagrams = new Map();
  const images = new Set();
  visit(tree, 'mdxjsEsm', (node) => {
    for (const statement of node.data.estree.body) {
      if (statement.type !== 'ImportDeclaration' || !statement.source.value.endsWith('.svg')) continue;
      const component = statement.specifiers.find((item) => item.type === 'ImportDefaultSpecifier');
      if (component) diagrams.set(component.local.name, statement.source.value);
    }
  });

  function imageUrl(source) {
    if (!/^(?:\.\/)?[^/]+\.(png|jpe?g|gif|webp|avif|svg)$/i.test(source)) {
      throw new Error(`Expected an image next to ${post.internal.contentFilePath}: ${source}`);
    }
    const filename = path.basename(source);
    images.add(filename);
    return new URL(encodeURIComponent(filename), url).href;
  }

  function render(node) {
    const { start, end } = node.position;
    if (node.type === 'mdxjsEsm') return '';
    if (node.type.startsWith('mdxJsx')) {
      if (diagrams.has(node.name)) {
        const source = diagrams.get(node.name);
        const label = node.attributes.find((attr) => attr.name === 'aria-label')?.value;
        const alt = typeof label === 'string' ? label : path.basename(source);
        return `![${escapeLabel(alt)}](${imageUrl(source)})`;
      }
      return node.children.map(render).join(node.type === 'mdxJsxFlowElement' ? '\n\n' : '');
    }
    let cursor = start.offset;
    let text = '';
    for (const child of node.children || []) {
      text += body.slice(cursor, child.position.start.offset) + render(child);
      cursor = child.position.end.offset;
    }
    text += body.slice(cursor, end.offset);
    if (node.url && !/^[a-z][a-z0-9+.-]*:/i.test(node.url)) {
      const target = node.type === 'image' && !node.url.startsWith('/')
        ? imageUrl(node.url) : new URL(node.url, url).href;
      const delimiter = node.type === 'definition' ? ']:' : '](';
      const offset = text.indexOf(node.url, text.lastIndexOf(delimiter) + delimiter.length);
      if (offset < 0) throw new Error(`Cannot resolve ${node.url} in ${url}`);
      text = text.slice(0, offset) + target + text.slice(offset + node.url.length);
    }
    return text;
  }

  const markdown = render(tree).replace(/^\n+|\n+$/g, '');
  for (const filename of images) {
    const source = path.join(path.dirname(post.internal.contentFilePath), filename);
    await fs.copyFile(source, path.join(directory, filename));
  }
  return markdown;
}

exports.writeMarkdown = async ({ siteUrl, author, description }, posts, parser) => {
  const heading = `# ${author.name}\n\n> ${description}`;
  const index = [heading, '', '## Blog posts', ''];
  const articles = [];
  for (const post of posts) {
    const { title, date, excerpt } = post.frontmatter;
    const url = `${siteUrl}${post.fields.slug}`;
    const directory = path.join('public', post.fields.slug);
    const body = await articleBody(post, parser, url, directory);
    const article = `# ${title}\n\n- Author: ${author.name}\n- Published: ${date}\n- Source: <${url}>\n\n${body}\n`;
    await fs.writeFile(path.join(directory, 'index.md'), article);
    articles.push({ title, date, excerpt, url, body, article });
    index.push(`- [${escapeLabel(title)}](${url}index.md)${excerpt ? `: ${excerpt}` : ''}`);
  }
  index.push('', '## Optional', '', `- [All posts](${siteUrl}/llms-full.txt)`,
    `- [About](${siteUrl}/about/)`, `- [RSS](${siteUrl}/rss.xml)`, `- [JSON Feed](${siteUrl}/feed.json)`,
    `- [Information diet (JSON)](${siteUrl}/diet.json)`, `- [Sitemap](${siteUrl}/sitemap-index.xml)`);
  await fs.writeFile('public/llms.txt', `${index.join('\n')}\n`);
  await fs.writeFile('public/llms-full.txt', articles.map(({ article }) => article).join('\n---\n\n'));
  return articles;
};
