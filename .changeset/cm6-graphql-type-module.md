---
'cm6-graphql': patch
---

Add `"type": "module"` to `package.json` so Node.js and SSR bundlers load the ESM entrypoint (`dist/index.js`) as an ES module without syntax errors or module-type warnings.
