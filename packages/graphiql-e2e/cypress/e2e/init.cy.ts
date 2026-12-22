const testQuery = `{
longDescriptionType {
  id
  image
  hasArgs
  test {
    id
    isTest
    __typename
  }
 }
}`;

const mockSuccess = {
  data: {
    longDescriptionType: {
      id: 'abc123',
      image: '/resources/logo.svg',
      hasArgs: '{"defaultValue":"test default value"}',
      test: {
        id: 'abc123',
        isTest: true,
        __typename: 'Test',
      },
    },
  },
};

describe('GraphiQL On Initialization', () => {
  it('Renders default value without error', () => {
    const containers = [
      '#graphiql',
      '.graphiql-container',
      '.graphiql-sessions',
      '.graphiql-editor-column',
      '.graphiql-editors',
      '.graphiql-response-column',
      '.graphiql-response',
      '.graphiql-editor-tool',
    ];
    cy.visitGraphiQL();
    cy.get('.graphiql-query-editor').contains('# Welcome to GraphiQL');
    for (const cSelector of containers) {
      cy.get(cSelector).should('be.visible');
    }
  });

  it('Places the action buttons on the editor side of the split', () => {
    cy.visitGraphiQL();
    // The prettify/merge/copy/save buttons belong to the query editor, so they
    // live in the editor column rather than floating over the response pane.
    cy.get('.graphiql-editor-column .graphiql-tab-strip-actions')
      .find('.graphiql-tab-strip-action')
      .should('have.length.at.least', 3);
    cy.get('.graphiql-response-column .graphiql-tab-strip-actions').should(
      'not.exist',
    );
  });

  it('Aligns headings and content in the built-in sidebar panes', () => {
    cy.visitGraphiQL();

    const panes = [
      ['Documentation Explorer', '.graphiql-doc-explorer-schema-root-row'],
      ['History', '.graphiql-history-empty'],
      ['Collections', '.graphiql-collections-empty'],
      ['Query Builder', '.graphiql-qb-op-header'],
    ] as const;
    for (const [title, content] of panes) {
      cy.showPlugin(title);
      cy.get(`.graphiql-side-panel[aria-label="${title}"]`).within(() => {
        for (const selector of ['.graphiql-panel-header-title', content]) {
          cy.get(selector)
            .first()
            .should($item => {
              const item = $item[0];
              const pane = item.closest('.graphiql-side-panel')!;
              const padding = parseFloat(getComputedStyle(item).paddingLeft);
              const inset =
                item.getBoundingClientRect().left -
                pane.getBoundingClientRect().left +
                padding;
              expect(inset, `${title} ${selector}`).to.be.closeTo(16, 0.5);
            });
        }
      });
    }
  });

  it('Executes a GraphQL query over HTTP that has the expected result', () => {
    cy.visitGraphiQL({ query: testQuery });
    cy.clickExecuteQuery();
    cy.assertQueryResult(mockSuccess);
  });
  it('Shows the expected error when the schema is invalid', () => {
    cy.intercept('/graphql', { fixture: 'bad-schema.json' });
    cy.visitGraphiQL();
    cy.containQueryResult('Names must');
  });
});
