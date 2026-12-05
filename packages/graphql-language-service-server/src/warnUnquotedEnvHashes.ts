import { readFileSync } from 'node:fs';
import type { Logger } from 'vscode-jsonrpc';

// Match the assignments read by dotenv 10, which parses one line at a time.
const assignment = /^\s*([\w.-]+)\s*=\s*(.*)?\s*$/;
const quotedValue =
  /^(?:"(?:\\"|[^"])*"|'(?:\\'|[^'])*'|`(?:\\`|[^`])*`)(?=\s*(?:#|$))/;

/**
 * Remove this warning and its call when the language server upgrades to a
 * dotenv major that treats unquoted hashes as comments.
 */
export function warnUnquotedEnvHashes(
  filePath: string,
  parsed: Record<string, string> | undefined,
  logger: Logger,
) {
  if (!parsed || !Object.values(parsed).some(value => value.includes('#'))) {
    return;
  }

  let source: string;
  try {
    source = readFileSync(filePath, 'utf8');
  } catch {
    return;
  }

  const unquotedHashKeys = new Set<string>();
  for (const line of source.split(/\r\n|\r|\n/)) {
    const match = line.match(assignment);
    if (!match) {
      continue;
    }
    const [, key, value = ''] = match;
    if (value.replace(quotedValue, '').includes('#')) {
      unquotedHashKeys.add(key);
    } else {
      unquotedHashKeys.delete(key);
    }
  }

  for (const [key, value] of Object.entries(parsed)) {
    if (value.includes('#') && unquotedHashKeys.has(key)) {
      logger.warn(
        `Unquoted # in ${key} in ${filePath} will start a comment in a future major version of graphql-language-service-server. Quote the value to preserve a literal #.`,
      );
    }
  }
}
