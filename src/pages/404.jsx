import React from 'react';
import Layout from '../components/Layout';
import Seo from '../components/Seo';

function FourOhFourPage() {
  return (
    <Layout hiddenHeading="Page not found">
      <p>To varying extents, we're all lost (404).</p>
    </Layout>
  );
}

export default FourOhFourPage;

export function Head({ location }) {
  return (
    <Seo
      title="Page not found | Blair Nangle"
      description="Page not found."
      pathname={location.pathname}
      noIndex
    />
  );
}
