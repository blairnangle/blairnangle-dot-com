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

const StyledBookList = styled.ul`
  list-style: none;
`;

const StyledBookItem = styled.li`
  font-size: 1.8rem;
  margin-bottom: 0.5em;
`;
const StyledBookLink = styled(XA)``;

function chooseHeading(bookList, shelf) {
  if (bookList.length === 0) {
    return '';
  }
  if (shelf === 'currentlyReading') {
    return 'Books I\'m currently reading (via Goodreads)';
  }

  return 'Twenty most recently read books (via Goodreads)';
}

function chooseDateSentence(content, shelf) {
  const date = shelf === 'currentlyReading' ? content.started : content.finished;
  if (!date || !date.trim()) {
    return null;
  }
  if (shelf === 'currentlyReading') {
    return <>(started on <time dateTime={date}>{date}</time>)</>;
  }

  return <>(finished on <time dateTime={date}>{date}</time>)</>;
}

function GoodreadsBooks({ bookList, shelf }) {
  const heading = chooseHeading(bookList, shelf);
  const books = bookList.length === 0 ? ''
    : bookList.map((content) => {
      const dateSentence = chooseDateSentence(content, shelf);
      return (
        <StyledBookItem key={content.url}>
          <StyledBookLink href={content.url}>
            {content.title}
            {content.author !== '' ? ` by ${content.author}` : ''}
          </StyledBookLink>
          {dateSentence && <DateSpan>{dateSentence}</DateSpan>}
        </StyledBookItem>
      );
    });

  return (
    <>
      <h2>{heading}</h2>
      <StyledBookList>{books}</StyledBookList>
    </>
  );
}

export default GoodreadsBooks;

GoodreadsBooks.propTypes = {
  bookList: PropTypes.arrayOf(PropTypes.shape({
    title: PropTypes.string.isRequired,
    author: PropTypes.string.isRequired,
    url: PropTypes.string.isRequired,
    finished: PropTypes.string,
    started: PropTypes.string,
  })).isRequired,
  shelf: PropTypes.string.isRequired,
};
