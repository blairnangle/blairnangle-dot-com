import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MARKER = '// [compat-patch]';

function appendIfMissing(relativePath, snippet) {
  const fullPath = path.join(rootDir, relativePath);
  if (!fs.existsSync(fullPath)) {
    return;
  }

  const content = fs.readFileSync(fullPath, 'utf8');
  if (content.includes(MARKER)) {
    return;
  }

  fs.writeFileSync(fullPath, `${content}\n${snippet}\n`, 'utf8');
}

// decode-uri-component@0.5.x is ESM-only; expose CJS default for Node require(esm)
// callers such as query-string@6 and source-map-resolve@0.5.
appendIfMissing(
  'node_modules/decode-uri-component/index.js',
  `${MARKER} Expose CJS default for Node require(esm) callers
export { decodeUriComponent as 'module.exports' };`,
);

// css-select 4 and 5 use domutils as their adapter. Version 4 dropped this re-export.
appendIfMissing(
  'node_modules/domutils/dist/index.js',
  `${MARKER} Restore the selector adapter used by Gatsby and Cheerio
export { isTag } from 'domhandler';`,
);

// file-type@21+ renamed fromFile/fromBuffer and dropped the default export;
// restore file-type@16 aliases for gatsby-core-utils and gatsby-source-filesystem.
appendIfMissing(
  'node_modules/file-type/index.js',
  `${MARKER} Expose file-type@16 compatibility aliases for Gatsby 5
import {
  fileTypeFromBuffer as _compatFromBuffer,
  fileTypeFromTokenizer as _compatFromTokenizer,
} from './core.js';
export const fromBuffer = _compatFromBuffer;
export const fromFile = fileTypeFromFile;
export const fromStream = fileTypeFromStream;
export const fromTokenizer = _compatFromTokenizer;
export default {
  fromBuffer: _compatFromBuffer,
  fromFile: fileTypeFromFile,
  fromStream: fileTypeFromStream,
  fromTokenizer: _compatFromTokenizer,
};`,
);

// glob@14 dropped the callback API and default CJS function export that Gatsby 5 expects;
// wrap the CJS entrypoint to support both glob@7 and glob@14 callers.
appendIfMissing(
  'node_modules/glob/dist/commonjs/index.min.js',
  `${MARKER} Expose glob@7 callable + .sync CJS compatibility for Gatsby 5
;(function () {
  var orig = module.exports;
  function compatGlob(pattern, options, cb) {
    if (typeof options === 'function') {
      cb = options;
      options = {};
    }
    var promise = orig.glob(pattern, options);
    if (typeof cb === 'function') {
      promise.then(
        function (files) { cb(null, files); },
        function (err) { cb(err); },
      );
      return;
    }
    return promise;
  }
  Object.keys(orig).forEach(function (key) {
    if (key !== '__esModule') {
      Object.defineProperty(compatGlob, key, Object.getOwnPropertyDescriptor(orig, key));
    }
  });
  module.exports = compatGlob;
})();`,
);
