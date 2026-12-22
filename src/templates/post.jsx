import React, { useEffect, useRef } from 'react';
import { graphql } from 'gatsby';
import Seo from '../components/Seo';
import styled from 'styled-components';

import Layout from '../components/Layout';

const StyledPostDate = styled.time`
  color: ${({ theme }) => theme.muted};
  font-weight: 400;
  display: block;
  margin-top: 1em;
  margin-bottom: 1em;
  text-align: right;
`;

function PostTemplate({ data, children }) {
  const { frontmatter } = data.mdx;
  const article = useRef(null);

  useEffect(() => {
    const observer = new window.ResizeObserver((entries) => {
      entries.forEach(({ target }) => {
        target.tabIndex = target.scrollWidth > target.clientWidth ? 0 : -1;
      });
    });
    article.current.querySelectorAll('pre').forEach((block) => observer.observe(block));
    return () => observer.disconnect();
  }, [children]);

  return (
    <Layout>
      <article ref={article}>
        <h1>{frontmatter.title}</h1>
        {children}
        <footer>
          <StyledPostDate dateTime={frontmatter.date}>{frontmatter.date}</StyledPostDate>
        </footer>
      </article>
    </Layout>
  );
}

export default PostTemplate;

export function Head({ data, location }) {
  const { title, excerpt, date, updated } = data.mdx.frontmatter;
  return (
    <>
      <Seo
        title={title}
        description={excerpt}
        pathname={location.pathname}
        datePublished={date}
        dateModified={updated}
      />
      {data.mdx.fields.hasMath && <link rel="stylesheet" href="/katex/katex.min.css" />}
      {data.mdx.fields.hasCode && <link rel="stylesheet" href="/prism.css" />}
    </>
  );
}

export const query = graphql`
  query($id: String!) {
    mdx(id: { eq: $id }) {
      fields {
        hasMath
        hasCode
      }
      frontmatter {
        title
        date
        updated
        excerpt
      }
    }
  }
`;
