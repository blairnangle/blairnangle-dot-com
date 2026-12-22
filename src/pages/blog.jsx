import React from 'react';
import { graphql } from 'gatsby';

import Layout from '../components/Layout';
import Seo from '../components/Seo';
import BlogListing from '../components/BlogListing';

function BlogPageInner(props) {
  try {
    const posts = props.data.allMdx ? props.data.allMdx.edges : [];

    return <BlogListing posts={posts} />;
  } catch (e) {
    return <h2>Unable to find any blog posts.</h2>;
  }
}

function BlogPage(props) {
  return (
    <Layout hiddenHeading="Blog">
      <BlogPageInner {...props} />
    </Layout>
  );
}

export default BlogPage;

export function Head({ data, location }) {
  const posts = data.allMdx.edges.map(({ node }) => ({ slug: node.fields.slug, title: node.frontmatter.title }));
  return <Seo pathname={location.pathname} posts={posts} />;
}

export const query = graphql`{
  allMdx(
    filter: {fields: {type: {eq: "post"}}, frontmatter: {publish: {eq: true}}}
    sort: {frontmatter: {date: DESC}}
  ) {
    edges {
      node {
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
  }
}`;
