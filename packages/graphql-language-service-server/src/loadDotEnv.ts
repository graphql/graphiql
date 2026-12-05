import { readFileSync } from 'node:fs';
import type { Logger } from 'vscode-jsonrpc';

// Match the assignments read by dotenv 10, which parses one line at a time.
const assignment = /^\s*([\w.-]+)\s*=\s*(.*)?\s*$/;
const quotedValue =
  /^(?:"(?:\\"|[^"])*"|'(?:\\'|[^'])*'|`(?:\\`|[^`])*`)(?=\s*(?:#|$))/;

export function loadDotEnv(filePath: string, logger: Logger) {
  let source: string;
  try {
    source = readFileSync(filePath, 'utf8');
  } catch {
    // Keep optional environment files silent when they cannot be read.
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

  const parsed: Record<string, string> = require('dotenv').parse(source);
  for (const [key, value] of Object.entries(parsed)) {
    if (!Object.hasOwn(process.env, key)) {
      process.env[key] = value;
    }
    if (unquotedHashKeys.has(key)) {
      logger.warn(
        `Unquoted # in ${key} in ${filePath} will start a comment in a future major version of graphql-language-service-server. Quote the value to preserve a literal #.`,
      );
    }
  }
}
