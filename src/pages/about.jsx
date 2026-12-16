import React from 'react';
import XA from '../components/ExternalAnchor';
import Layout from '../components/Layout';
import Seo from '../components/Seo';

const about = () => (
  <Layout hiddenHeading="About">
    <div>
      <p>
        I write software at
        {' '}
        <XA href="https://kevel.com/">Kevel</XA>
        .
      </p>
    </div>
  </Layout>
);

export default about;

export function Head({ location }) {
  return <Seo title="About Blair Nangle" description="I write software at Kevel." pathname={location.pathname} />;
}
