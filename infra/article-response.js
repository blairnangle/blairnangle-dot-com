// Downstream caches see the original URL, not CloudFront's rewritten cache key.
// eslint-disable-next-line no-unused-vars
function handler(event) {
  const response = event.response;
  const vary = response.headers.vary;
  const values = vary ? (vary.multiValue || [vary]).map((entry) => entry.value).join(', ') : '';
  const fields = values.toLowerCase().split(',').map((field) => field.trim());
  if (!fields.includes('*') && !fields.includes('accept')) {
    response.headers.vary = { value: values ? `${values}, Accept` : 'Accept' };
  }
  return response;
}
