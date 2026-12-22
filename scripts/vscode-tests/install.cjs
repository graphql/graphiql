const { basename } = require('node:path');
const { VSCodeCommandError } = require('@vscode/test-electron');

// VS Code 1.104.0 can abort in the ESM loader during CLI shutdown on
// Windows and Linux. Repeat the forced install and require a clean exit.
async function installVSIX(version, vsixPath, install) {
  const filename = basename(vsixPath);
  const maxAttempts = 3;
  for (let attempt = 1; ; attempt++) {
    try {
      return await install();
    } catch (error) {
      if (
        attempt >= maxAttempts ||
        version !== '1.104.0' ||
        !(error instanceof VSCodeCommandError) ||
        error.exitCode !== 134 ||
        !error.stderr.includes(
          'FATAL ERROR: v8::ToLocalChecked Empty MaybeLocal',
        ) ||
        !error.stderr.includes('getPackageScopeConfig') ||
        !error.stdout.includes(
          `Extension '${filename}' was successfully installed.`,
        )
      ) {
        throw error;
      }
      console.warn(
        `VS Code ${version} CLI aborted after installing ${filename} (exit 134). Retrying (${attempt + 1}/${maxAttempts}).`,
      );
    }
  }
}

module.exports = { installVSIX };
