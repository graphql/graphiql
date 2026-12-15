Cypress.Screenshot.defaults({ capture: 'viewport' });

const feature = Cypress.expose('feature');
const modifier = Cypress.platform === 'darwin' ? 'Meta' : 'Control';
const editor = '.graphiql-query-editor .view-lines';
const query = 'query Proof { test { id } }';
const answer = { data: { test: { id: 'abc123' } } };

function openEditor(text) {
  cy.visitGraphiQL({ query: text });
  cy.get(editor).should('be.visible');
  cy.get('.graphiql-status-bar-conn-connected').should('be.visible');
  cy.get('[aria-label="Run operation"]').should('be.enabled');
}

before(() => {
  cy.request({ url: '/graphql', qs: { query: '{ test { id } }' } })
    .its('body')
    .should('deep.equal', answer);
  openEditor(query);
  cy.title().should('eq', 'GraphiQL');
  cy.screenshot('doctor-ready');
});

if (feature === 'doctor') {
  it('loads the built editor with the local schema', () => {
    cy.get(editor).should('contain.text', 'Proof');
  });
}

function observeProof() {
  cy.intercept('POST', '/graphql', request => {
    if (request.body.operationName === 'Proof') {
      request.alias = 'proof';
    }
  });
}

function checkResult() {
  cy.wait('@proof').then(({ request, response }) => {
    expect(request.body.query).to.equal(query);
    expect(response.statusCode).to.equal(200);
    expect(response.body).to.deep.equal(answer);
  });
  cy.get('.graphiql-response-method').should('have.text', 'POST');
  cy.get('.graphiql-response-status-code').should('contain.text', '200');
  cy.get('.result-window').should('contain.text', 'abc123');
}

function focusEditor() {
  cy.get(editor).realClick();
  cy.focused().closest('.graphiql-query-editor').should('exist');
}

function editorActions(label, shortcut, click) {
  return {
    button(id) {
      cy.screenshot(id + '-before');
      click();
    },
    shortcut(id) {
      focusEditor();
      cy.screenshot(id + '-before', { capture: 'runner' });
      cy.realPress(shortcut);
    },
    menu(id) {
      cy.get(editor).realClick({ button: 'right' });
      // Monaco mounts the context menu inside a shadow root.
      cy.contains('[role="menuitem"]', label, { includeShadowDom: true })
        .should('be.visible')
        .as('command');
      cy.screenshot(id + '-before', { capture: 'runner' });
      cy.get('@command').realClick();
    },
    palette(id) {
      focusEditor();
      cy.realPress('F1');
      cy.get('.quick-input-widget input').should('have.focus');
      cy.realType(label.toLowerCase());
      cy.contains('.quick-input-list .monaco-list-row', label).should(
        'be.visible',
      );
      cy.screenshot(id + '-before', { capture: 'runner' });
      cy.realPress('Enter');
    },
  };
}

function journey(group, actions, drive) {
  if (feature !== 'all' && feature !== group) {
    return;
  }
  for (const [entry, action] of Object.entries(actions)) {
    const id = group + '-' + entry;
    it(id, () => {
      drive(action, id);
      cy.screenshot(id + '-after');
    });
  }
}

journey(
  'run',
  editorActions('Run Operation', [modifier, 'Enter'], () =>
    cy.clickExecuteQuery(),
  ),
  (run, id) => {
    openEditor(query);
    observeProof();
    run(id);
    checkResult();
  },
);

journey(
  'prettify',
  editorActions('Prettify Editors', ['Control', 'Shift', 'p'], () =>
    cy.clickPrettify(),
  ),
  (prettify, id) => {
    openEditor('{test{id}}');
    prettify(id);
    const formatted = '{\n  test {\n    id\n  }\n}\n';
    cy.assertEditorValue(formatted);
    cy.location('search').should(search => {
      expect(new URLSearchParams(search).get('query')).to.equal(formatted);
    });
    cy.get(editor).find('.view-line').should('have.length.at.least', 5);
  },
);

journey(
  'docs',
  {
    rail: () => cy.showPlugin('Documentation Explorer'),
    shortcut() {
      focusEditor();
      cy.realPress([modifier, 'k']);
      cy.dataCy('doc-explorer-input').should('have.focus');
    },
  },
  (open, id) => {
    openEditor(query);
    open();
    cy.dataCy('doc-explorer-input').type('test');
    cy.dataCy('doc-explorer-option').should('have.length', 7);
    cy.screenshot(id + '-matches');
    cy.contains('[data-cy="doc-explorer-option"]', /^TestInput$/).click();
    cy.get('.graphiql-doc-explorer-breadcrumb-current').should(
      'have.text',
      'TestInput',
    );
    cy.screenshot(id + '-type');
    cy.get('.graphiql-doc-explorer-breadcrumb-root').click();
    cy.get('.graphiql-doc-explorer-breadcrumb').should('not.exist');
    cy.get('.graphiql-doc-explorer-schema-root-row').should('be.visible');
  },
);

journey('history', { rail: () => cy.showPlugin('History') }, (open, id) => {
  openEditor(query);
  observeProof();
  cy.clickExecuteQuery();
  checkResult();
  openEditor('query Other { isTest }');
  open();
  cy.get('[aria-label="Set active: Proof"]').should('be.visible');
  cy.screenshot(id + '-before');
  cy.get('[aria-label="Set active: Proof"]').click();
  cy.assertEditorValue(query);
  cy.waitForQueryCommit(query);
  cy.clickExecuteQuery();
  checkResult();
  cy.screenshot(id + '-replayed');
  cy.get('.graphiql-history-item').should('have.length', 1);
});
