// A more specific range overrides a wildcard, even when its quality is zero.
function prefersMarkdown(accept) {
  const quality = Object.create(null);
  const values = accept.multiValue || [accept];
  values.forEach((header) => {
    header.value.toLowerCase().split(',').forEach((range) => {
      const parts = range.split(';');
      const type = parts.shift().trim();
      let weight = 1;
      parts.forEach((part) => {
        const parameter = part.trim();
        if (/^q\s*=/.test(parameter)) {
          const value = parameter.slice(parameter.indexOf('=') + 1).trim();
          weight = /^(0(\.\d{0,3})?|1(\.0{0,3})?)$/.test(value) ? Number(value) : 0;
        }
      });
      quality[type] = Math.max(quality[type] || 0, weight);
    });
  });

  const markdown = quality['text/markdown'];
  if (!markdown) return false;
  // Prefer HTML on explicit ties, but prefer an explicit request over a wildcard tie.
  if (quality['text/html'] !== undefined) return markdown > quality['text/html'];
  return markdown >= (quality['text/*'] ?? quality['*/*'] ?? 0);
}

// eslint-disable-next-line no-unused-vars
function handler(event) {
  const request = event.request;
  const accept = request.headers.accept;
  // Rewriting before the cache lookup separates variants without caching every Accept string.
  if (accept && prefersMarkdown(accept)) request.uri += 'index.md';
  return request;
}
