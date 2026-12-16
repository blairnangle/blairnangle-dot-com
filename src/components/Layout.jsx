import React from 'react';
import styled from 'styled-components';
import { Link } from 'gatsby';
import 'prismjs/themes/prism.css';
import 'katex/dist/katex.min.css';

import Nav from './Nav';
import ThemeToggle from './ThemeToggle';

import GlobalStyle from './GlobalStyle';

const Container = styled.div`
  max-width: 83rem;
  padding: 1em 1em 2em;
  margin: 0 auto;

  @media (min-width: 350px) {
    padding: 1em 1.5em 4em;
  }

  @media (min-width: 520px) {
    padding: 2rem 2em 6rem;
  }
`;

const VisuallyHiddenHeading = styled.h1`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;

const TitleRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const StyledTitle = styled.div`
  font-size: 2em;
  font-weight: bold;
  margin: 0.3em 0;

  @media (min-width: 350px) {
    margin: 0.5em 0 0.2em;
  }

  @media (min-width: 520px) {
    margin: 0.667em 0;
  }
`;

const TitleLink = styled(Link)`
  color: ${({ theme }) => theme.titleText};
  text-decoration: none;
  border: none;

  &:hover {
    color: ${({ theme }) => theme.link};
  }
`;

function Layout({ children, home = false, hiddenHeading }) {
  return (
    <Container>
      <GlobalStyle />
      <header>
        <TitleRow>
          <StyledTitle as={home ? 'h1' : 'div'}>
            <TitleLink to="/">Blair Nangle</TitleLink>
          </StyledTitle>
          <ThemeToggle />
        </TitleRow>
        <Nav />
      </header>
      <main>
        {hiddenHeading && <VisuallyHiddenHeading>{hiddenHeading}</VisuallyHiddenHeading>}
        {children}
      </main>
    </Container>
  );
}

export default Layout;
