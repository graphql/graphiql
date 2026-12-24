// Start the download before React evaluates, once the app bundle has arrived.
void import('monaco-graphql/esm/monaco-editor.js').catch(() => {
  // The provider handles initialization errors when it requests the same module.
});
