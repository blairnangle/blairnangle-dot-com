import React from 'react';
import styled from 'styled-components';
import PropTypes from 'prop-types';
import XA from './ExternalAnchor';

const DateSpan = styled.span`
  display: none;
  color: ${({ theme }) => theme.muted};
  margin-left: 0.5em;

  @media (min-width: 520px) {
    display: inline;
  }
`;

const StyledFilmList = styled.ul`
  list-style: none;
`;

const StyledFilmItem = styled.li`
  font-size: 1.8rem;
  margin-bottom: 0.5em;
`;
const StyledArticleLink = styled(XA)``;

function LetterboxdFilms({ filmList }) {
  const heading = filmList.length === 0 ? '' : 'Twenty most recently watched films (via Letterboxd)';
  const films = filmList.length === 0 ? ''
    : filmList.map((content) => (
      <StyledFilmItem key={content.url}>
        <StyledArticleLink href={content.url}>
          {content.title}
          {' '}
          (
          {content.film_year}
          )
        </StyledArticleLink>
        <DateSpan>
          (watched on
          {' '}
          <time dateTime={content.date}>{content.date}</time>
          )
        </DateSpan>
      </StyledFilmItem>
    ));

  return (
    <>
      <h2>{heading}</h2>
      <StyledFilmList>{films}</StyledFilmList>
    </>
  );
}

export default LetterboxdFilms;

LetterboxdFilms.propTypes = {
  filmList: PropTypes.arrayOf(PropTypes.shape({
    title: PropTypes.string.isRequired,
    url: PropTypes.string.isRequired,
    date: PropTypes.string.isRequired,
    film_year: PropTypes.string.isRequired,
  })).isRequired,
};
