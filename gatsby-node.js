const path = require('path');
const fs = require('node:fs/promises');
const { createProcessor } = require('@mdx-js/mdx');
const { default: remarkMath } = require('remark-math');
const { visit } = require('unist-util-visit');
const { createFilePath } = require('gatsby-source-filesystem');
const { writeMarkdown } = require('./scripts/markdown');
const { writeFeeds } = require('./scripts/feeds');
const { publishedDiet, snapshot } = require('./scripts/diet');
const { validateDiet } = require('./src/diet-data');

const parser = createProcessor({ remarkPlugins: [remarkMath] });

exports.onCreatePage = async ({ page, actions, cache, reporter }) => {
  if (page.path !== '/diet/' || page.context.diet) return;
  let diet;
  if (process.env.DIET_SNAPSHOT) {
    diet = validateDiet(JSON.parse(await fs.readFile(process.env.DIET_SNAPSHOT, 'utf8')));
  } else {
    try {
      diet = await publishedDiet();
    } catch (error) {
      reporter.warn(`Cannot load diet.json: ${error.message}. Trying cached data or the public lists.`);
      diet = await cache.get('diet-snapshot') || await snapshot();
    }
  }
  await cache.set('diet-snapshot', diet);
  actions.deletePage(page);
  actions.createPage({ ...page, context: { ...page.context, diet } });
};

// Keep the optional field queryable even when no article has been revised.
exports.createSchemaCustomization = ({ actions }) => {
  actions.createTypes('type MdxFrontmatter { updated: Date @dateformat }');
};

exports.onPostBuild = async ({ graphql }) => {
  const { data, errors } = await graphql(`
    {
      site { siteMetadata { siteUrl title description author { name } } }
      allMdx(
        filter: { fields: { type: { eq: "post" } }, frontmatter: { publish: { eq: true } } }
        sort: { frontmatter: { date: DESC } }
      ) {
        nodes {
          body
          internal { contentFilePath }
          fields { slug }
          frontmatter { title date excerpt }
        }
      }
    }
  `);
  if (errors) throw errors[0];
  const { siteMetadata } = data.site;
  const articles = await writeMarkdown(siteMetadata, data.allMdx.nodes, parser);
  await writeFeeds(siteMetadata, articles);
};

// Keep these styles out of Gatsby's inline global CSS, preserving KaTeX's relative font URLs.
exports.onPreBootstrap = async () => {
  const katex = require.resolve('katex/dist/katex.min.css');
  const fonts = path.join(path.dirname(katex), 'fonts');
  await fs.mkdir('public/katex', { recursive: true });
  await Promise.all([
    fs.copyFile(katex, 'public/katex/katex.min.css'),
    fs.copyFile(require.resolve('prismjs/themes/prism.css'), 'public/prism.css'),
    fs.cp(fonts, 'public/katex/fonts', { recursive: true }),
  ]);
};

exports.onCreateNode = ({ node, getNode, actions }) => {
  const { createNodeField } = actions;

  try {
    if (node.internal.type === 'Mdx') {
      const { sourceInstanceName } = getNode(node.parent);

      let slug = '';
      switch (sourceInstanceName) {
      case 'blogPosts': {
        slug = createFilePath({
          node,
          getNode,
        });

        // Parse MDX rather than treating shell variables in code blocks as maths.
        const types = new Set();
        visit(parser.parse(node.body), ({ type }) => { types.add(type); });
        createNodeField({ node, name: 'hasMath', value: types.has('math') || types.has('inlineMath') });
        createNodeField({ node, name: 'hasCode', value: types.has('code') || types.has('inlineCode') });

        createNodeField({
          node,
          name: 'slug',
          value: `/blog${slug}`,
        });

        createNodeField({
          node,
          name: 'type',
          value: 'post',
        });
        break;
      }

      case 'pages':
      default:
        slug = createFilePath({
          node,
          getNode,
          basePath: 'pages',
        });

        createNodeField({
          node,
          name: 'slug',
          value: slug,
        });

        createNodeField({
          node,
          name: 'type',
          value: 'page',
        });
        break;
      }
    }
  } catch (e) {
    console.log({ e });
  }
};

exports.createPages = ({ graphql, actions }) => {
  const { createPage } = actions;

  return new Promise((resolve, reject) => {
    graphql(`
      {
        allMdx(filter: {frontmatter: {publish: {eq: true}}}) {
          edges {
            node {
              id
              fields {
                slug
                type
              }
              internal {
                contentFilePath
              }
            }
          }
        }
      }
    `).then((result) => {
      if (result.errors) {
        console.error(result.errors);
        reject(result.errors);
      }

      result.data.allMdx.edges.forEach(({ node }) => {
        const templatePath = './src/templates/post.jsx';

        createPage({
          path: node.fields.slug,
          component: `${path.resolve(templatePath)}?__contentFilePath=${node.internal.contentFilePath}`,
          context: {
            // Data passed to context is available in page queries as GraphQL variables.
            id: node.id,
            slug: node.fields.slug,
          },
        });
      });
      resolve();
    });
  });
};

exports.onCreateWebpackConfig = ({ actions }) => {
  actions.setWebpackConfig({
    resolve: {
      modules: [path.resolve(__dirname, 'src'), 'node_modules'],
    },
  });
};
