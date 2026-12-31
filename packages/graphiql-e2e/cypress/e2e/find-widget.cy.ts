describe('GraphiQL find widget', () => {
  it('Hides the find and replace widget when dismissed', () => {
    cy.visitGraphiQL();
    const widget = '.graphiql-query-editor .find-widget';

    cy.window().then(win => {
      const editor = win.__MONACO.editor
        .getEditors()
        .find(candidate =>
          candidate.getModel()?.uri.path.endsWith('operation.graphql'),
        )!;
      return editor.getAction('actions.find')!.run();
    });
    cy.get(widget).should('be.visible');
    cy.get(`${widget} [aria-label^="Close"]`).click();
    cy.get(widget).should('have.attr', 'aria-hidden', 'true');
    cy.get(widget).should('not.be.visible');

    cy.window().then(win => {
      const editor = win.__MONACO.editor
        .getEditors()
        .find(candidate =>
          candidate.getModel()?.uri.path.endsWith('operation.graphql'),
        )!;
      return editor.getAction('editor.action.startFindReplaceAction')!.run();
    });
    cy.get(widget).should('be.visible').and('have.class', 'replaceToggled');
    cy.get(`${widget} [aria-label^="Close"]`).click();
    cy.get(widget).should('have.attr', 'aria-hidden', 'true');
    cy.get(widget).should('not.be.visible');
  });
});
