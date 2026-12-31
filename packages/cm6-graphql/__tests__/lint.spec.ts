// @vitest-environment jsdom
import { forceLinting, forEachDiagnostic } from '@codemirror/lint';
import { EditorView } from '@codemirror/view';
import { buildSchema } from 'graphql';
import { describe, expect, it, vi } from 'vitest';
import { lint } from '../src/lint';
import { stateExtensions } from '../src/state';

const schema = buildSchema('type Query { hero: String }');

async function getHighlightedText(doc: string) {
  const view = new EditorView({
    doc,
    extensions: [lint, stateExtensions(schema)],
  });
  const highlighted: string[] = [];
  forceLinting(view);
  await vi.waitFor(() => {
    forEachDiagnostic(view.state, (_diagnostic, from, to) => {
      highlighted.push(view.state.sliceDoc(from, to));
    });
    expect(highlighted).not.toEqual([]);
  });
  view.destroy();
  return highlighted;
}

describe('lint', () => {
  it('highlights exactly the unknown field', async () => {
    expect(await getHighlightedText('{\n  title \n}')).toEqual(['title']);
  });

  it('highlights exactly the token with a syntax error', async () => {
    expect(await getHighlightedText('invalid { hero }')).toEqual(['invalid']);
  });
});
