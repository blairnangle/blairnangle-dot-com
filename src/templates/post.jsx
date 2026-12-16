import React from 'react';
import { graphql } from 'gatsby';
import Seo from '../components/Seo';
import styled from 'styled-components';
import { Disqus } from 'gatsby-plugin-disqus';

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

  return (
    <Layout>
      <h1>{frontmatter.title}</h1>
      {children}
      <StyledPostDate>{frontmatter.date}</StyledPostDate>
      <Disqus
        config={{
          url: typeof window !== 'undefined' ? window.location.href : '',
          identifier: frontmatter.title,
          title: frontmatter.title,
        }}
      />
    </Layout>
  );
}

export default PostTemplate;

export function Head({ data, location }) {
  const { title, excerpt } = data.mdx.frontmatter;
  return <Seo title={title} description={excerpt} pathname={location.pathname} article />;
}

export const query = graphql`
  query($id: String!) {
    mdx(id: { eq: $id }) {
      frontmatter {
        title
        date
        excerpt
      }
    }
  }
`;
