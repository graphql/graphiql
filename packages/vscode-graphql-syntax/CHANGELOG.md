# vscode-graphql-syntax

## 2.0.1

### Patch Changes

- [#4415](https://github.com/graphql/graphiql/pull/4415) [`eb89957`](https://github.com/graphql/graphiql/commit/eb899578a6b05858436305ad39292755ec66076c) Thanks [@mvanhorn](https://github.com/mvanhorn)! - Prevent GraphQL syntax highlighting from leaking into JavaScript and TypeScript after `.graphql()` member calls.

- [#4858](https://github.com/graphql/graphiql/pull/4858) [`5f5fac7`](https://github.com/graphql/graphiql/commit/5f5fac72116fb8036647337860a7fee841d385a8) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Keep highlighting subsequent definitions after a schema, enum or type extension without a body, or a type on the same line.

- [#4858](https://github.com/graphql/graphiql/pull/4858) [`5f5fac7`](https://github.com/graphql/graphiql/commit/5f5fac72116fb8036647337860a7fee841d385a8) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Prevent escaped quotes in descriptions from changing the highlighting of the rest of the schema. Recover on the next line after an unfinished single-line description or string value.

- [#4858](https://github.com/graphql/graphiql/pull/4858) [`5f5fac7`](https://github.com/graphql/graphiql/commit/5f5fac72116fb8036647337860a7fee841d385a8) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Highlight `extend` for every kind of GraphQL type extension and schema extension.

- [#4858](https://github.com/graphql/graphiql/pull/4858) [`5f5fac7`](https://github.com/graphql/graphiql/commit/5f5fac72116fb8036647337860a7fee841d385a8) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Keep default values highlighted as values when a newline or comment follows the equals sign.

- [#4858](https://github.com/graphql/graphiql/pull/4858) [`5f5fac7`](https://github.com/graphql/graphiql/commit/5f5fac72116fb8036647337860a7fee841d385a8) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Give integer literals their own TextMate scope. Decimal and exponent literals keep the float scope.

- [#4858](https://github.com/graphql/graphiql/pull/4858) [`5f5fac7`](https://github.com/graphql/graphiql/commit/5f5fac72116fb8036647337860a7fee841d385a8) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Highlight GraphQL in Python gql calls at the start of a line or immediately after an assignment.

- [#4858](https://github.com/graphql/graphiql/pull/4858) [`5f5fac7`](https://github.com/graphql/graphiql/commit/5f5fac72116fb8036647337860a7fee841d385a8) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Stop GraphQL highlighting at the end of a Relay.QL tagged template in JavaScript.

- [#4858](https://github.com/graphql/graphiql/pull/4858) [`5f5fac7`](https://github.com/graphql/graphiql/commit/5f5fac72116fb8036647337860a7fee841d385a8) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Highlight fields, arguments, variables and schema operations with whitespace before the colon.

- [#4858](https://github.com/graphql/graphiql/pull/4858) [`5f5fac7`](https://github.com/graphql/graphiql/commit/5f5fac72116fb8036647337860a7fee841d385a8) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Highlight union members after directives, leading pipes, comments and line breaks.

## 2.0.0

### Major Changes

- [#4761](https://github.com/graphql/graphiql/pull/4761) [`346502f`](https://github.com/graphql/graphiql/commit/346502f17ff245ae7f8ea77a73b2e5a037441d39) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Require VS Code 1.104.0 or later and its Node.js 22.18.0 or newer extension host for language features, inline execution, and syntax highlighting. All three extensions share this minimum. Upgrade VS Code to use these releases; installing a newer system Node does not upgrade the extension host.
  
  The language extension also includes the Astro compiler's WebAssembly file in its VSIX, restoring embedded GraphQL completion in Astro files.

### Patch Changes

- [#4818](https://github.com/graphql/graphiql/pull/4818) [`bc94b7a`](https://github.com/graphql/graphiql/commit/bc94b7a1f5b761799b5f070da53648da53d690e8) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Publish the extensions to the VS Code Marketplace and Open VSX using OIDC trusted publishing.

## 1.3.13

### Patch Changes

- [#4491](https://github.com/graphql/graphiql/pull/4491) [`d34c539`](https://github.com/graphql/graphiql/commit/d34c53970e21fa244bdea95a7dd4d9e3fa6b8129) Thanks [@rrbe](https://github.com/rrbe)! - Fix highlighting of consecutive field and argument descriptions without separating commas, preventing description punctuation from causing subsequent code to be highlighted as documentation.

- [#4494](https://github.com/graphql/graphiql/pull/4494) [`e19ba2d`](https://github.com/graphql/graphiql/commit/e19ba2d06e0431a93b53210e77ecef0d27bbda26) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Fix highlighting of compact defaults and descriptions that follow default values on the same line.

## 1.3.12

### Patch Changes

- [#4385](https://github.com/graphql/graphiql/pull/4385) [`bd73a95`](https://github.com/graphql/graphiql/commit/bd73a95154021981d40294a76b24e3266b3a7287) Thanks [@glen-84](https://github.com/glen-84)! - Highlight GraphQL string values — including single-line and block (triple-quoted) strings in directive and field arguments, list items, and default values — as strings instead of comments. Descriptions are now scoped as documentation (`comment.block.documentation` / `comment.line.documentation`) so themes can style them distinctly while still defaulting to comment colors.

## 1.3.11

### Patch Changes

- [#4267](https://github.com/graphql/graphiql/pull/4267) [`e4f5148`](https://github.com/graphql/graphiql/commit/e4f5148f2acbe7a9068fab432bae8200c0c0bf6b) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Burning patch version due to previous release failure.

## 1.3.10

### Patch Changes

- [#4255](https://github.com/graphql/graphiql/pull/4255) [`42d6049`](https://github.com/graphql/graphiql/commit/42d60499f012bab5087f6c9637b40949a8448b68) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Burning patch version due to previous release failure.

## 1.3.9

### Patch Changes

- [#4183](https://github.com/graphql/graphiql/pull/4183) [`2ef9389`](https://github.com/graphql/graphiql/commit/2ef9389311c6308f637a2493251c00bdb57b1421) Thanks [@trevor-scheer](https://github.com/trevor-scheer)! - Fix VS Code extension publishing scripts

- [#4143](https://github.com/graphql/graphiql/pull/4143) [`7979bf5`](https://github.com/graphql/graphiql/commit/7979bf5418ed702cc086a4857a583e625d09bf7e) Thanks [@Netail](https://github.com/Netail)! - Add syntax highlighting support for subscription operations.

- [#4144](https://github.com/graphql/graphiql/pull/4144) [`f7e2a56`](https://github.com/graphql/graphiql/commit/f7e2a562a2e11a248a38525db0322aac691a94c1) Thanks [@jsmnbom](https://github.com/jsmnbom)! - Add `text.html.vue` as inline injection target.

  [This PR](https://github.com/vuejs/language-tools/pull/5856) broke tooling by changing the vue grammar scope from `source.vue` to `text.html.vue`. This adds `text.html.vue` as an additional injection target for GraphQL syntax highlighting so that it works in both cases.

## 1.3.8

### Patch Changes

- [#3792](https://github.com/graphql/graphiql/pull/3792) [`40da77b`](https://github.com/graphql/graphiql/commit/40da77b32b35d33b5ebf883b60a6020de8d3be6c) Thanks [@idosela](https://github.com/idosela)! - Add syntax highlighting support for the repeatable keyword on a directive definition.

## 1.3.7

### Patch Changes

- [#3773](https://github.com/graphql/graphiql/pull/3773) [`31edfab`](https://github.com/graphql/graphiql/commit/31edfab441304d8eb3358acebc475c51e5646e8b) Thanks [@yaacovCR](https://github.com/yaacovCR)! - use latest stable version of graphql 16.9.0 for bundled libraries & tests

## 1.3.6

### Patch Changes

- [#3592](https://github.com/graphql/graphiql/pull/3592) [`5e521080`](https://github.com/graphql/graphiql/commit/5e52108038d8d5e97f8d21a9c22bb9048fa377f0) Thanks [@acao](https://github.com/acao)! - Remove ruby support for code highlighting, users should use `ruby-lsp` for graphql highlighting instead!

## 1.3.5

### Patch Changes

- [#3545](https://github.com/graphql/graphiql/pull/3545) [`e9fc21ab`](https://github.com/graphql/graphiql/commit/e9fc21ab5f403a3e26cec555b29e5fb9db436838) Thanks [@kitten](https://github.com/kitten)! - Fix TextMate grammar to support string literals that don’t immediately follow a function call's left-parenthesis (`(`).

## 1.3.4

### Patch Changes

- [#3543](https://github.com/graphql/graphiql/pull/3543) [`defc126b`](https://github.com/graphql/graphiql/commit/defc126b107961d7a4ba093b35b1d77bb7018a79) Thanks [@acao](https://github.com/acao)! - Temporarily revert a syntax highlighting bugfix that caused more bugs

## 1.3.3

### Patch Changes

- [#3518](https://github.com/graphql/graphiql/pull/3518) [`e502c41e`](https://github.com/graphql/graphiql/commit/e502c41e68440e7331cfc74d8c78fd092f3354a8) Thanks [@kitten](https://github.com/kitten)! - Fix TextMate grammar to support string literals that don’t immediately follow a function call's left-parenthesis (`(`).

## 1.3.2

### Patch Changes

- [#3529](https://github.com/graphql/graphiql/pull/3529) [`a38152ef`](https://github.com/graphql/graphiql/commit/a38152ef1248a480d5cad384780f82214a84f16d) Thanks [@acao](https://github.com/acao)! - fix triple double quote comment syntax by disabling inline double quote js strings for now

## 1.3.1

### Patch Changes

- [#3519](https://github.com/graphql/graphiql/pull/3519) [`8188e3e6`](https://github.com/graphql/graphiql/commit/8188e3e6fd979bcf2fbdf9568deb0c88d0df99e2) Thanks [@acao](https://github.com/acao)! - bump ovsx

## 1.3.0

### Minor Changes

- [#3475](https://github.com/graphql/graphiql/pull/3475) [`98af5307`](https://github.com/graphql/graphiql/commit/98af53071bb27afc0afc82d66f539c1ac08315b3) Thanks [@XiNiHa](https://github.com/XiNiHa)! - Add Astro file support

## 1.2.3

### Patch Changes

- [#3490](https://github.com/graphql/graphiql/pull/3490) [`334224b4`](https://github.com/graphql/graphiql/commit/334224b4502fda9fd77684da63cac00b8a7c1ee7) Thanks [@acao](https://github.com/acao)! - - add ruby syntax support
  - add graphql syntax support in markdown codeblocks for js, ts, jsx, tsx, svelte, vue, ruby, rescript, reason, ocaml, php and python
  - make textmate injectors more performant and specific, eliminate redundant config

  Big thanks to [@RedCMD](https://github.com/RedCMD) and [@aeschli](https://github.com/aeschli) for your help!

## 1.2.2

### Patch Changes

- [#3269](https://github.com/graphql/graphiql/pull/3269) [`2fb7f1f5`](https://github.com/graphql/graphiql/commit/2fb7f1f5d8a69a5de572b783de7801d5993f758a) Thanks [@acao](https://github.com/acao)! - fix ovsx release

## 1.2.1

### Patch Changes

- [#3224](https://github.com/graphql/graphiql/pull/3224) [`5971d528`](https://github.com/graphql/graphiql/commit/5971d528b0608e76d9d109103f64857a790a99b9) Thanks [@acao](https://github.com/acao)! - try removing some packages from pre.json

## 1.2.1-alpha.0

### Patch Changes

- [#3224](https://github.com/graphql/graphiql/pull/3224) [`5971d528`](https://github.com/graphql/graphiql/commit/5971d528b0608e76d9d109103f64857a790a99b9) Thanks [@acao](https://github.com/acao)! - try removing some packages from pre.json

## 1.2.0

### Minor Changes

- [#3106](https://github.com/graphql/graphiql/pull/3106) [`40690901`](https://github.com/graphql/graphiql/commit/40690901603a678ad6aa8e38f63b14e6b53d315c) Thanks [@hugo-vrijswijk](https://github.com/hugo-vrijswijk)! - Add syntax highlighting in Scala

### Patch Changes

- [#3133](https://github.com/graphql/graphiql/pull/3133) [`a8f21ad3`](https://github.com/graphql/graphiql/commit/a8f21ad3cf1c2ead95fa2c95372d01bafff8fee9) Thanks [@acao](https://github.com/acao)! - ci: test formatting fix with a changeset

## 1.1.0

### Minor Changes

- [#3019](https://github.com/graphql/graphiql/pull/3019) [`ae43add6`](https://github.com/graphql/graphiql/commit/ae43add68c39825580fc8fc63a0b4c55f9fb70ad) Thanks [@mjmahone](https://github.com/mjmahone)! - Adds syntax highlighting for arguments on fragment spreads as well as variable definitions on fragments.

## 1.0.6

### Patch Changes

- [#2926](https://github.com/graphql/graphiql/pull/2926) [`10e97bbe`](https://github.com/graphql/graphiql/commit/10e97bbe6c9ff81bae73b11ba81ac2b69eca2772) Thanks [@elijaholmos](https://github.com/elijaholmos)! - support cts and mts file extensions

## 1.0.5

### Patch Changes

- [#2849](https://github.com/graphql/graphiql/pull/2849) [`9b98c1b6`](https://github.com/graphql/graphiql/commit/9b98c1b63a184385d22a8457cfdfebf01387697f) Thanks [@acao](https://github.com/acao)! - docs typo bug - `/* GraphQL */` (not `/* GraphiQL */`) is the delimiter for `vscode-graphql-syntax` & `vscode-graphql` language support

## 1.0.4

### Patch Changes

- [#2573](https://github.com/graphql/graphiql/pull/2573) [`a358ac1d`](https://github.com/graphql/graphiql/commit/a358ac1d00082643e124085bca09992adeef212a) Thanks [@acao](https://github.com/acao)! - ## Enhancement

  Here we move vscode grammars and basic language support to a new [`GraphQL.vscode-graphql-syntax`](https://marketplace.visualstudio.com/items?itemName=GraphQL.vscode-graphql-syntax) extension. `GraphQL.vscode-graphql` now depends on this new syntax extension. This constitutes no breaking change for `vscode-graphql` users, as this extension will be installed automatically as an `extensionDependency` for `vscode-graphql`. Both extensions will now have independent release lifecycles, but vscode will keep them both up to date for you :)

  Firstly, this allows users to only install the syntax highlighting extension if they don't need LSP server features.

  Secondly, this subtle but important change allows alternative LSP servers and non-LSP graphql extensions to use (and contribute!) to our shared, graphql community syntax highlighting. In some ways, it acts as a shared tooling & annotation spec, though it is intended just for vscode, it perhaps can be used as a point of reference for others implementing (embedded) graphql syntax highlighting elsewhere!

  If your language and/or library and/or framework would like vscode highlighting, come [join the party](https://github.com/graphql/graphiql/tree/main/packages/vscode-graphql-syntax#contributing)!

  If you use relay, we would highly reccomend using the `relay-compiler lsp` extension for vscode [Relay Graphql](https://marketplace.visualstudio.com/items?itemName=meta.relay) (`meta.relay`). They will be [using the new standalone syntax extension](https://github.com/facebook/relay/pull/4032) very soon!

  Even non-relay users may want to try this extension as an alternative to our reference implementation, as relay's configuration has relative similarity with `graphql-config`'s format, and doesn't necessitate the use of relay client afaik. We are working hard to optimize and improve `graphql-language-service-server` as a typescript reference implementation, and have some exciting features coming soon, however it's hard to offer more than a brand new & highly performant graphql LSP server written in Rust based on the latest graphql spec with a (mostly) paid team and dedicated open source ecosystem community of co-maintainers! And their implementation appears to allow you to opt out of any relay-specific conventions if you need more flexibility.
