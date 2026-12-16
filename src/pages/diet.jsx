import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import Seo from '../components/Seo';
import InstapaperArticles from '../components/InstapaperArticles';
import GoodreadsBooks from '../components/GoodreadsBooks';
import LetterboxdFilms from '../components/LetterboxdFilms';

import sources from '../diet-sources.json';

function GoodreadsCurrentlyReading() {
  const [books, setBooks] = useState([]);

  useEffect(() => {
    fetch(sources.currentlyReading).then(
      (response) => response.json(),
    ).then((booksData) => {
      setBooks(booksData);
    }).catch(
      (err) => {
        console.log(err, ' error');
      },
    );
  }, []);

  return <GoodreadsBooks bookList={books} shelf="currentlyReading" />;
}

function GoodreadsRead() {
  const [books, setBooks] = useState([]);

  useEffect(() => {
    fetch(sources.finished).then(
      (response) => response.json(),
    ).then((booksData) => {
      setBooks(booksData);
    }).catch(
      (err) => {
        console.log(err, ' error');
      },
    );
  }, []);

  return <GoodreadsBooks bookList={books} shelf="read" />;
}

function Instapaper() {
  const [articles, setArticles] = useState([]);

  useEffect(() => {
    fetch(sources.articles).then(
      (response) => response.json(),
    ).then((articlesData) => {
      setArticles(articlesData);
    }).catch(
      (err) => {
        console.log(err, ' error');
      },
    );
  }, []);

  return <InstapaperArticles articleList={articles} />;
}

function Letterboxd() {
  const [films, setFilms] = useState([]);

  useEffect(() => {
    fetch(sources.films).then(
      (response) => response.json(),
    ).then((filmsData) => {
      setFilms(filmsData);
    }).catch(
      (err) => {
        console.log(err, ' error');
      },
    );
  }, []);

  return <LetterboxdFilms filmList={films} />;
}

function InformationDiet() {
  return (
    <Layout>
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
      <GoodreadsCurrentlyReading />
      <GoodreadsRead />
      <Instapaper />
      <Letterboxd />
    </Layout>
  );
}

export default InformationDiet;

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
