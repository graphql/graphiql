beforeEach(() => {
  cy.visitGraphiQL();
});

it('keeps the documentation pane at workspace height while closed', () => {
  const pane = () => cy.get('.graphiql-plugin');
  const expectWorkspaceHeight = () =>
    pane().should(([element]) => {
      const height = element.getBoundingClientRect().height;
      const workspaceHeight =
        element.parentElement!.getBoundingClientRect().height;
      expect(height).to.be.closeTo(workspaceHeight, 1);
    });

  pane().should('have.css', 'position', 'absolute');
  expectWorkspaceHeight();

  cy.showPlugin('Documentation Explorer');
  cy.get('.graphiql-doc-explorer').should('be.visible');
  expectWorkspaceHeight();

  cy.hidePlugin('Documentation Explorer');
  pane().should('have.css', 'position', 'absolute');
  expectWorkspaceHeight();
});

describe('GraphiQL DocExplorer - button', () => {
  beforeEach(() => {
    cy.showPlugin('Documentation Explorer');
  });
  it('Toggles doc pane on', () => {
    cy.get('.graphiql-doc-explorer').should('be.visible');
  });

  it('Toggles doc pane back off', () => {
    cy.hidePlugin('Documentation Explorer');
  });
});

describe('GraphiQL DocExplorer - search', () => {
  beforeEach(() => {
    cy.showPlugin('Documentation Explorer');
    cy.dataCy('doc-explorer-input').type('test');
    cy.dataCy('doc-explorer-option').should('have.length', 7);
  });

  it('Searches docs for values', () => {
    cy.dataCy('doc-explorer-list').should('not.have.attr', 'hidden');
  });

  it('Navigates to a docs entry on selecting a search result', () => {
    cy.contains('[data-cy="doc-explorer-option"]', /^TestInput$/).click();
    cy.get('.graphiql-doc-explorer-breadcrumb-current').should(
      'have.text',
      'TestInput',
    );
  });

  it('Allows searching fields within a type', () => {
    cy.contains('[data-cy="doc-explorer-option"]', /^TestInput$/).click();
    cy.dataCy('doc-explorer-input').clear().type('list');
    cy.dataCy('doc-explorer-option').should('have.length', 14);
    cy.get('.graphiql-doc-explorer-search-divider').should(
      'have.text',
      'Other results',
    );
    cy.dataCy('doc-explorer-option').contains('hasArgs');
  });

  it('Closes popover when blurring input', () => {
    cy.dataCy('doc-explorer-input').focus();
    cy.dataCy('doc-explorer-input').type('list');
    cy.dataCy('doc-explorer-input').blur();
    cy.dataCy('doc-explorer-list').should('not.exist');
  });

  it('Navigates back', () => {
    cy.contains('[data-cy="doc-explorer-option"]', /^TestInput$/).click();
    // Click the root breadcrumb segment (first link, at depth 0 = "Root")
    cy.get('.graphiql-doc-explorer-breadcrumb-root').click();
    // After navigating back, breadcrumb disappears (at root level, no breadcrumb shown)
    cy.get('.graphiql-doc-explorer-breadcrumb').should('not.exist');
  });

  it('Type fields link to their own docs entry', () => {
    cy.contains('[data-cy="doc-explorer-option"]', /\.isTest$/).click();
    cy.get('.graphiql-doc-explorer-breadcrumb-current').should(
      'have.text',
      'isTest',
    );
    cy.get('.graphiql-doc-explorer-field-card-description').should(
      'have.text',
      'Is this a test schema? Sure it is.',
    );
  });
});

describe('GraphQL DocExplorer - deprecated fields', () => {
  it('should show deprecated fields details when expanding', () => {
    // Open doc explorer
    cy.showPlugin('Documentation Explorer');

    // Select query type
    cy.get('.graphiql-doc-explorer-type-name').first().click();

    // Show deprecated fields
    cy.contains('Show Deprecated Fields').click();

    // Click into the deprecated field to view its documentation
    cy.contains(
      '.graphiql-doc-explorer-field-row--deprecated .graphiql-doc-explorer-field-row-name',
      'deprecatedField',
    ).click();

    // Assert description and deprecation reason are shown
    cy.get('.graphiql-doc-explorer-field-card-description').should(
      'contain.text',
      'This field is an example of a deprecated field',
    );
    cy.get('.graphiql-markdown-deprecation').should(
      'contain.html',
      '<p>No longer in use, try <code>test</code> instead.</p>',
    );
  });
});

describe('GraphQL DocExplorer - deprecated arguments', () => {
  it('should show deprecated arguments category title', () => {
    // Open doc explorer
    cy.showPlugin('Documentation Explorer');

    // Select query type
    cy.get('.graphiql-doc-explorer-type-name').first().click();

    // Navigate into the field that has a deprecated argument. Match the field
    // name node specifically; other fields' descriptions also mention "hasArgs".
    cy.contains('.graphiql-doc-explorer-field-row-name', /^hasArgs$/).click();

    cy.contains('Show Deprecated Arguments').click();
    cy.get('.graphiql-doc-explorer-arguments-list-header').contains(
      'DEPRECATED ARGUMENTS',
    );
    cy.get('.graphiql-markdown-deprecation').should(
      'have.text',
      'Argument "deprecatedArg" is deprecated. Use "string" instead.\n',
    );
  });
});
