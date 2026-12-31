import assert from 'node:assert/strict';

export async function typing(page, url) {
  const reports = Array.from({ length: 20 }, (_, report) => {
    const fields = Array.from(
      { length: 20 },
      (_field, i) =>
        `  item${i}: test { id isTest person { name friends { name } } hasArgs(id: ${report * 20 + i}) }`,
    );
    return `query Report${report} {\n${fields.join('\n')}\n}`;
  }).join('\n');
  const query = prefix =>
    `query Dashboard {\n  ${prefix}Report: test { id }\n}\n${reports}`;
  let prefix = '';
  const start = new URL(url);
  start.searchParams.set('query', query(prefix));
  await page.goto(start.href);
  await page.locator('.graphiql-status-bar-conn-connected').waitFor();
  const line = page.locator('.graphiql-query-editor .view-line').nth(1);
  await line.click();
  await page.keyboard.press('Home');

  async function type(text) {
    for (const key of text) {
      prefix += key;
      const expected = query(prefix);
      await page.keyboard.press(key);
      await page.waitForURL(
        location => location.searchParams.get('query') === expected,
      );
      const visible = await line.textContent();
      assert.equal(
        visible.replaceAll('\u00a0', ' ').trim(),
        `${prefix}Report: test { id }`,
      );
    }
  }

  await type('new');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable', { timeDomain: 'threadTicks' });
  async function scriptTime() {
    const { metrics } = await cdp.send('Performance.getMetrics');
    return (
      metrics.find(metric => metric.name === 'ScriptDuration').value * 1000
    );
  }
  const input = 'CustomerActivity';
  const startTime = await scriptTime();
  await type(input);
  const elapsed = (await scriptTime()) - startTime;
  await cdp.detach();

  const response = page.waitForResponse(
    res => new URL(res.url()).pathname === '/graphql',
  );
  await page
    .getByRole('button', { name: 'Run operation', exact: true })
    .click();
  const result = await response;
  assert.equal(result.status(), 200);
  assert.deepEqual(await result.json(), {
    data: { [`${prefix}Report`]: { id: 'abc123' } },
  });
  return {
    ms: elapsed / input.length,
    keys: input.length,
    lines: query(prefix).split('\n').length,
  };
}
