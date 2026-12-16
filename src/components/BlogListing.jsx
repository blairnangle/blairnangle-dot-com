import React from 'react';
import styled from 'styled-components';
import { Link } from 'gatsby';

const PostDate = styled.time`
  display: none;
  color: ${({ theme }) => theme.muted};
  margin-left: 0.5em;

  @media (min-width: 520px) {
    display: inline;
  }
`;

const StyledBlogListing = styled.ul`
  list-style: none;
`;

const StyledBlogItem = styled.li`
  font-size: 1.8rem;
  margin-bottom: 0.5em;
`;
const StyledBlogLink = styled(Link)``;

function BlogListing({ posts }) {
  const postLinks = posts.map((post) => (
    <StyledBlogItem key={post.node.fields.slug}>
      <StyledBlogLink to={post.node.fields.slug}>
        {post.node.frontmatter.title}
      </StyledBlogLink>
      <PostDate dateTime={post.node.frontmatter.date}>
        (
        {post.node.frontmatter.date}
        )
      </PostDate>
    </StyledBlogItem>
  ));

  return <StyledBlogListing>{postLinks}</StyledBlogListing>;
}

export default BlogListing;
