function setQuery(query: string) {
  cy.setEditorValue(query);
}

function clickSaveOperation() {
  cy.get('[aria-label="Save query"], [aria-label="Save operation"]').click();
}

function saveNewOperation() {
  clickSaveOperation();
  cy.contains('label', 'Operation name')
    .find('input')
    .clear()
    .type('Saved operation');
  cy.get('[role="dialog"]')
    .contains('button', /^Save$/)
    .click();
  cy.get('[role="dialog"]').should('not.exist');
}

function expectBodyFontSize(selector: string) {
  cy.get(selector).should($inputs => {
    for (const input of $inputs) {
      const style = getComputedStyle(input);
      expect(style.fontSize).to.equal(
        style.getPropertyValue('--font-size-body').trim(),
      );
    }
  });
}

function expectPersistedQuery(query: string) {
  cy.window().then(win => {
    const state = JSON.parse(win.localStorage.getItem('graphiql:tabState')!);
    expect(state.tabs[state.activeTabIndex]).to.include({
      query,
      lastSavedQuery: query,
    });
    expect(win.localStorage.getItem('graphiql:query')).to.equal(query);
  });
}

function reopenSavedOperation(query: string) {
  cy.reload();
  cy.waitForQueryEditor();
  cy.assertEditorValue(query);
  cy.get('[aria-label="Show Collections"]').click();
  cy.contains('.graphiql-collection-item-row', 'Saved operation').click();
  cy.assertEditorValue(query);
}

describe('Collections saves', () => {
  it('uses the small radius token for collection actions', () => {
    cy.visitGraphiQL();
    cy.showPlugin('Collections');
    cy.get('.graphiql-container').invoke('css', '--radius-sm', '7px');
    cy.get('[aria-label="New collection"]').should(
      'have.css',
      'border-radius',
      '7px',
    );
  });

  it('uses the body font size for inputs in the save dialog', () => {
    cy.visitGraphiQL({ defaultQuery: '' });
    setQuery('query Saved { id }');

    clickSaveOperation();
    expectBodyFontSize('[role="dialog"] :is(input, select)');
  });

  it('rounds the conflict list in an external import dialog', () => {
    cy.visitGraphiQL({ query: 'query Saved { id }', portalContainer: 'body' });
    saveNewOperation();
    cy.showPlugin('Collections');
    cy.get('[aria-label="Export collections"]').click();
    cy.get('[role="dialog"] textarea').then($export => {
      const changed = String($export.val()).replace(
        'Saved operation',
        'Renamed operation',
      );
      cy.realPress('Escape');
      cy.get('[role="dialog"]').should('not.exist');
      cy.get('[aria-label="Import collections"]').click();
      cy.get('input[type="file"]').selectFile({
        contents: Cypress.Buffer.from(changed),
        fileName: 'collections.json',
      });
    });
    cy.contains('button', /^Import$/).click();
    cy.contains('button', 'Review each').click();
    cy.get('.graphiql-conflict-review-list').should(
      'have.css',
      'border-radius',
      '4px',
    );
  });

  it('uses the body font size when editing a saved operation inline', () => {
    cy.visitGraphiQL({ defaultQuery: '' });
    setQuery('query Saved { id }');
    saveNewOperation();

    cy.get('[aria-label="Show Collections"]').click();
    cy.get('[aria-label="Rename Saved operation"]').click();
    cy.get('.graphiql-collection-item-edit-form').invoke(
      'css',
      'font-size',
      '11px',
    );
    expectBodyFontSize('.graphiql-collection-item-edit-form input');
  });

  it('survives reloading before any edit or tab-persistence timer runs', () => {
    cy.clock(Date.now(), ['setTimeout', 'clearTimeout']);
    cy.visitGraphiQL({ defaultQuery: '' });
    cy.get('[aria-label="Show Collections"]').should('be.visible');
    const query = 'query Saved { id }';
    setQuery(query);

    saveNewOperation();

    expectPersistedQuery(query);
    reopenSavedOperation(query);
  });

  it('persists updates to a linked item without losing later unsaved edits', () => {
    cy.clock(Date.now(), ['setTimeout', 'clearTimeout']);
    cy.visitGraphiQL({ defaultQuery: '' });
    cy.get('[aria-label="Show Collections"]').should('be.visible');
    setQuery('query First { id }');
    saveNewOperation();
    const query = 'query Updated { image }';
    setQuery(query);

    clickSaveOperation();

    cy.get('[role="dialog"]').should('not.exist');
    expectPersistedQuery(query);
    reopenSavedOperation(query);
    const unsavedQuery = 'query Unsaved { id image }';
    setQuery(unsavedQuery);
    cy.contains('.graphiql-collection-item-row', 'Saved operation').click();
    cy.assertEditorValue(unsavedQuery);
  });
});
