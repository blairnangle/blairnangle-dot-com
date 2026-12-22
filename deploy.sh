#!/bin/bash
set -euo pipefail

LOCAL_ARTIFACTS_DIR="$1"
S3_BUCKET="$2"
CLOUDFRONT_DISTRIBUTION_ID="$3"

# Gatsby fingerprints bundles with 20 hex digits and static assets with 32.
bundle_hash=$(printf '[0-9a-f]%.0s' {1..20})
asset_hash=$(printf '[0-9a-f]%.0s' {1..32})
immutable=("*-${bundle_hash}.js" "styles.${bundle_hash}.css" "static/${asset_hash}/*" "static/*-${asset_hash}.*")
revalidate=('*.html' 'page-data/*')

# Unlike sync, cp also updates Cache-Control on unchanged objects.
upload() {
  local policy=$1
  shift
  aws s3 cp "${LOCAL_ARTIFACTS_DIR}" "s3://${S3_BUCKET}/" --recursive --cache-control "$policy" "$@"
}

assets=(--exclude '*')
pages=(--exclude '*')
other=(--exclude 'blog/*/index.md' --exclude 'feed.json')
for pattern in "${immutable[@]}"; do
  assets+=(--include "$pattern")
  other+=(--exclude "$pattern")
done
for pattern in "${revalidate[@]}"; do
  pages+=(--include "$pattern")
  other+=(--exclude "$pattern")
done

# Publish dependencies before the pages that reference them.
upload 'public,max-age=31536000,immutable' "${assets[@]}"
upload 'public,max-age=3600' "${other[@]}"
upload 'public,max-age=3600' --exclude '*' --include 'blog/*/index.md' --content-type 'text/markdown; charset=utf-8'
upload 'public,max-age=3600' --exclude '*' --include 'feed.json' --content-type 'application/feed+json'
upload 'public,max-age=0,must-revalidate' "${pages[@]}"

invalidation=$(aws cloudfront create-invalidation --distribution-id "${CLOUDFRONT_DISTRIBUTION_ID}" \
  --paths '/*' --query 'Invalidation.Id' --output text)
echo "Created CloudFront invalidation $invalidation"
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then
  echo "invalidation=$invalidation" >> "$GITHUB_OUTPUT"
fi
