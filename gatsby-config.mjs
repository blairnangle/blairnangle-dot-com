import { dirname } from 'path';
import { fileURLToPath } from 'url';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

const __dirname = dirname(fileURLToPath(import.meta.url));

const config = {
  trailingSlash: 'always',
  siteMetadata: {
    title: 'Blair Nangle\'s Blog',
    description: 'Blog posts by Blair Nangle',
    siteUrl: 'https://blairnangle.com',
    author: {
      name: 'Blair Nangle',
      sameAs: [
        'https://github.com/blairnangle',
        'https://linkedin.com/in/blairnangle/',
        'https://stackoverflow.com/users/4304123/blair-nangle',
      ],
    },
  },
  plugins: [
    'gatsby-plugin-sitemap',
    {
      resolve: 'gatsby-plugin-feed',
      options: {
        feeds: [
          {
            title: 'Blair Nangle\'s Blog',
            output: '/rss.xml',
            feed_url: 'https://blairnangle.com/rss.xml',
            language: 'en',
            query: `{
              allMdx(
                filter: {fields: {type: {eq: "post"}}, frontmatter: {publish: {eq: true}}}
                sort: {frontmatter: {date: DESC}}
              ) {
                nodes {
                  frontmatter {
                    title
                    date
                    excerpt
                  }
                  fields {
                    slug
                  }
                }
              }
            }`,
            serialize: ({ query: { site, allMdx } }) => allMdx.nodes.map(({ frontmatter, fields }) => {
              const url = `${site.siteMetadata.siteUrl}${fields.slug}`;

              return {
                title: frontmatter.title,
                description: frontmatter.excerpt,
                date: frontmatter.date,
                url,
                // Keep existing feed IDs stable when adding trailing slashes.
                guid: url.replace(/\/$/, ''),
              };
            }),
          },
        ],
      },
    },
    {
      resolve: 'gatsby-plugin-styled-components',
    },
    'gatsby-transformer-sharp',
    'gatsby-plugin-sharp',
    {
      resolve: 'gatsby-plugin-react-svg',
      options: {
        rule: {
          // Only inline Excalidraw-generated SVGs as React components.
          // Named `*.excalidraw.svg` so this never touches other SVGs.
          include: /\.excalidraw\.svg$/,
        },
      },
    },
    {
      resolve: 'gatsby-plugin-manifest',
      options: {
        name: 'Blair Nangle',
        short_name: 'Blair Nangle',
        start_url: '/',
        icon: 'static/favicon.ico',
      },
    },
    {
      resolve: 'gatsby-source-filesystem',
      options: {
        name: 'pages',
        path: `${__dirname}/src/pages/`,
      },
    },
    {
      resolve: 'gatsby-source-filesystem',
      options: {
        name: 'blogPosts',
        path: `${__dirname}/src/content/posts/blog`,
      },
    },
    {
      resolve: 'gatsby-plugin-nprogress',
      options: {
        color: '#0000ff',
      },
    },
    {
      resolve: 'gatsby-plugin-mdx',
      options: {
        extensions: ['.md', '.mdx'],
        gatsbyRemarkPlugins: [
          { resolve: 'gatsby-remark-autolink-headers' },
          { resolve: 'gatsby-remark-prismjs', options: {} },
          { resolve: 'gatsby-remark-smartypants' },
          {
            resolve: 'gatsby-remark-images',
          },
        ],
        mdxOptions: {
          remarkPlugins: [remarkMath],
          rehypePlugins: [rehypeKatex],
        },
      },
    },
  ],
};

export default config;
