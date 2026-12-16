import React from 'react';
import { graphql, useStaticQuery } from 'gatsby';
import bitter from '@fontsource-variable/bitter/files/bitter-latin-wght-normal.woff2';

function Seo({ title, description, pathname, article = false, noIndex = false }) {
  const { site } = useStaticQuery(graphql`
    query SeoMetadata {
      site {
        siteMetadata {
          siteUrl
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

  return (
    <>
      <html lang="en" />
      <title>{pageTitle}</title>
      <meta name="description" content={summary} />
      <meta name="theme-color" content="#ffffff" />
      <link rel="preload" href={bitter} as="font" type="font/woff2" crossOrigin="anonymous" />
      {noIndex ? (
        <meta name="robots" content="noindex" />
      ) : (
        <>
          <link rel="canonical" href={url} />
          <meta property="og:url" content={url} />
        </>
      )}
      <meta property="og:type" content={article ? 'article' : 'website'} />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={summary} />
      <meta name="twitter:card" content="summary" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={summary} />
    </>
  );
}

export default Seo;
