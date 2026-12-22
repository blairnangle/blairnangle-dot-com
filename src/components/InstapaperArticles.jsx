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

const StyledArticleList = styled.ul`
  list-style: none;
`;

const StyledArticleItem = styled.li`
  font-size: 1.8rem;
  margin-bottom: 0.5em;
`;
const StyledArticleLink = styled(XA)``;

function InstapaperArticles({ articleList }) {
  const heading = articleList.length === 0 ? '' : 'Most recently read articles (via Instapaper)';
  const articles = articleList.length === 0 ? ''
    : articleList.map((content) => (
      <StyledArticleItem key={content.url}>
        <StyledArticleLink href={content.url}>
          {content.title}
        </StyledArticleLink>
        <DateSpan>
          (read on
          {' '}
          <time dateTime={content.date_read}>{content.date_read}</time>
          )
        </DateSpan>
      </StyledArticleItem>
    ));

  return (
    <>
      <h2>{heading}</h2>
      <StyledArticleList>{articles}</StyledArticleList>
    </>
  );
}

export default InstapaperArticles;

InstapaperArticles.propTypes = {
  articleList: PropTypes.arrayOf(PropTypes.shape({
    title: PropTypes.string.isRequired,
    url: PropTypes.string.isRequired,
    date_read: PropTypes.string.isRequired,
  })).isRequired,
};
