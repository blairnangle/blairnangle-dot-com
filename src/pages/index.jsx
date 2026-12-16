import React from 'react';

import Layout from '../components/Layout';
import Seo from '../components/Seo';

function Index() {
  return (
    <Layout home>
      <div className="home-image">
        <p>You have arrived.</p>
      </div>
    </Layout>
  );
}

export default Index;

export function Head({ location }) {
  return <Seo title="Blair Nangle" description="Blair Nangle's personal website" pathname={location.pathname} />;
}
