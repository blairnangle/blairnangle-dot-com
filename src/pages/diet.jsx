import React, { useEffect, useState } from 'react';
import { graphql } from 'gatsby';
import Layout from '../components/Layout';
import Seo from '../components/Seo';
import InstapaperArticles from '../components/InstapaperArticles';
import GoodreadsBooks from '../components/GoodreadsBooks';
import LetterboxdFilms from '../components/LetterboxdFilms';

import { validateDiet } from '../diet-data';

function useDiet(initial) {
  const [diet, setDiet] = useState(initial);
  useEffect(() => {
    const controller = new window.AbortController();
    fetch('/diet.json', { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`diet.json: HTTP ${response.status}`);
        return response.json();
      })
      .then(validateDiet)
      .then((data) => {
        if (!initial.dateModified || data.dateModified > initial.dateModified) setDiet(data);
      })
      .catch(() => {
        // The static lists remain usable when the refresh fails or navigation cancels it.
      });
    return () => controller.abort();
  }, [initial]);
  return diet;
}

function itemList(name, type, entries) {
  return {
    '@type': 'ItemList',
    name,
    numberOfItems: entries.length,
    itemListElement: entries.map((entry, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': type,
        name: entry.title,
        url: entry.url,
        author: entry.author ? { '@type': 'Person', name: entry.author } : undefined,
      },
    })),
  };
}

function InformationDiet({ pageContext, data }) {
  const diet = useDiet(pageContext.diet);
  const { siteUrl } = data.site.siteMetadata;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'My information diet',
    url: `${siteUrl}/diet/`,
    isPartOf: { '@id': `${siteUrl}/#website` },
    author: { '@id': `${siteUrl}/about/#person` },
    dateModified: diet.dateModified,
    mainEntity: [
      itemList('Currently reading', 'Book', diet.books.currently_reading),
      itemList('Books read', 'Book', diet.books.finished),
      itemList('Articles read', 'Article', diet.articles),
      itemList('Films watched', 'Movie', diet.films),
    ],
  };
  return (
    <Layout>
      {/* Keep structured data in sync with client-side list updates. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
      />
      <h1>My information diet</h1>
      <div>
        <p>
          Do you ever wonder where my half-baked ideas come from?
          Are you ever puzzled by my ability to hold two conflicting
          (yet both wrong) ideas in my head at once?
          Now you can see where they were stolen from!
        </p>
        <p>
          You can see the code that powers this page
          {' '}
          <a href="https://github.com/blairnangle/diet">here</a>
          .
        </p>
        <p>
          Thank you for indulging me in this signalling exercise.
        </p>
      </div>
      <GoodreadsBooks bookList={diet.books.currently_reading} shelf="currentlyReading" />
      <GoodreadsBooks bookList={diet.books.finished} shelf="read" />
      <InstapaperArticles articleList={diet.articles} />
      <LetterboxdFilms filmList={diet.films} />
    </Layout>
  );
}

export default InformationDiet;

export const query = graphql`{ site { siteMetadata { siteUrl } } }`;

export function Head({ location }) {
  return (
    <>
      <Seo
        title="Information diet | Blair Nangle"
        description="Books, articles and films from my information diet."
        pathname={location.pathname}
      />
      <link rel="alternate" type="application/json" href="/diet.json" title="Information diet" />
    </>
  );
}
