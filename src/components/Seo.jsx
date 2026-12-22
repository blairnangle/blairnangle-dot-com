import React from 'react';
import { graphql, useStaticQuery } from 'gatsby';
import bitter from '@fontsource-variable/bitter/files/bitter-latin-wght-normal.woff2';

function structuredData({ siteUrl, author }, { pathname, title, description, datePublished, dateModified, posts }) {
  const person = {
    '@type': 'Person',
    '@id': `${siteUrl}/about/#person`,
    url: `${siteUrl}/about/`,
    name: author.name,
    sameAs: author.sameAs,
  };
  const websiteId = `${siteUrl}/#website`;
  const publisher = { '@id': person['@id'] };
  const url = `${siteUrl}${pathname}`;

  if (pathname === '/') {
    return {
      '@type': 'WebSite',
      '@id': websiteId,
      url,
      name: title,
      description,
      author: person,
      publisher,
    };
  }
  if (pathname === '/about/') return person;
  if (posts) {
    return {
      '@type': 'CollectionPage',
      url,
      name: title,
      description,
      isPartOf: { '@id': websiteId },
      publisher: person,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: posts.length,
        itemListElement: posts.map((post, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: post.title,
          url: `${siteUrl}${post.slug}`,
        })),
      },
    };
  }
  if (datePublished) {
    return {
      '@type': 'BlogPosting',
      '@id': `${url}#post`,
      mainEntityOfPage: url,
      isPartOf: { '@id': websiteId },
      headline: title,
      description,
      datePublished,
      dateModified: dateModified || undefined,
      author: person,
      publisher,
    };
  }
  return null;
}

function Seo({ title, description, pathname, datePublished, dateModified, posts, noIndex = false }) {
  const { site } = useStaticQuery(graphql`
    query SeoMetadata {
      site {
        siteMetadata {
          siteUrl
          author {
            name
            sameAs
          }
          title
          description
        }
      }
    }
  `);
  const metadata = site.siteMetadata;
  const pageTitle = title || metadata.title;
  const summary = description || metadata.description;
  const url = `${metadata.siteUrl}${pathname}`;
  const schema = structuredData(metadata, {
    pathname, title: pageTitle, description: summary, datePublished, dateModified, posts,
  });

  return (
    <>
      <html lang="en" />
      <title>{pageTitle}</title>
      <meta name="description" content={summary} />
      <meta name="theme-color" content="#ffffff" />
      <link rel="preload" href={bitter} as="font" type="font/woff2" crossOrigin="anonymous" />
      <link rel="alternate" type="application/rss+xml" title={metadata.title} href={`${metadata.siteUrl}/rss.xml`} />
      <link
        rel="alternate"
        type="application/feed+json"
        title={metadata.title}
        href={`${metadata.siteUrl}/feed.json`}
      />
      {datePublished && <link rel="alternate" type="text/markdown" href={`${url}index.md`} />}
      {noIndex ? (
        <meta name="robots" content="noindex" />
      ) : (
        <>
          <link rel="canonical" href={url} />
          <meta property="og:url" content={url} />
        </>
      )}
      <meta property="og:type" content={datePublished ? 'article' : 'website'} />
      {datePublished && <meta property="article:published_time" content={datePublished} />}
      {dateModified && <meta property="article:modified_time" content={dateModified} />}
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={summary} />
      <meta name="twitter:card" content="summary" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={summary} />
      {schema && (
        <script type="application/ld+json">
          {JSON.stringify({ '@context': 'https://schema.org', ...schema }).replace(/</g, '\\u003c')}
        </script>
      )}
    </>
  );
}

export default Seo;
