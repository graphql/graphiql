---
name: graphiql-pr
description: Open or update pull requests in graphql/graphiql. Run the relevant verification skill and attach comparable before and after screenshots when they help reviewers evaluate a UI change.
---

# GraphiQL pull requests

Review the diff against the intended base and run the [repository checks](../../../AGENTS.md#build-and-verify) relevant to the changed packages. For an existing PR, check its current base, head and description with `gh pr view "$pr" -R graphql/graphiql --json baseRefName,baseRefOid,headRefOid,body`. In a stack, compare each branch with its immediate parent.

## Choose evidence

For the web IDE, follow [verify-graphiql](../verify-graphiql/SKILL.md). Build the revision under test with `pnpm build:graphiql` and run the matching recipe, for example `.agents/skills/verify-graphiql/verify run`. If no recipe reaches the affected state, run `.agents/skills/verify-graphiql/verify doctor` to check startup, then drive that state in Chrome. The [Cypress commands](../../../packages/graphiql-e2e/cypress/support/commands.ts) provide selectors and common actions. For extensions, follow [verify-vscode](../verify-vscode/SKILL.md). Exercise standalone examples in their own app.

Attach screenshots when reviewers can see the change or when preserving a particular appearance matters. Explain what to compare, including any custom theme or embedding setup. For behavior a still image can't show, give the reproduction steps and observed result. Skip the screenshot steps for nonvisual changes.

## Compare the same screen

- Build the base and head separately. Record each commit and its evidence directory. Use the same disposable data, viewport, theme, density, font size and interaction on each revision. Wait for fonts, data and animations to settle.
- Compare the same point in both runs. For example, take `screenshots/journeys.cy.js/run-button-after.png` from each evidence directory. The `-before` and `-after` filenames within one run describe a user action on a single revision.
- Inspect the images at review size. Crop consistently, keeping relevant context. Exclude secrets, personal data and unrelated browser chrome. If a revision can't reproduce the screen, label the available evidence and explain the gap.

## Publish the comparison

Keep images outside the code diff. Put the selected PNGs alongside `body.md` in a temporary directory (`$dir`). For an update, start from the latest PR body and replace only the relevant comparison. Explain the difference in a short caption and use descriptive alt text.

```md
| Before                                                | After                                                  |
| ----------------------------------------------------- | ------------------------------------------------------ |
| ![Response picker overlaps the divider](./before.png) | ![Response picker fits above the divider](./after.png) |
```

Check `gh pr create --help` or `gh pr edit --help` for `--attach`. When available, GitHub CLI replaces the matching local paths in the body with uploaded asset URLs. Use the command for the requested action.

For a new PR, push the head branch first.

```sh
gh pr create -R graphql/graphiql --base "$base" --head "$head" \
  --title "$title" --body-file "$dir/body.md" \
  --attach "$dir/before.png" --attach "$dir/after.png"
```

For an existing PR, confirm the base, head and body still match the versions you used.

```sh
gh pr edit "$pr" -R graphql/graphiql --body-file "$dir/body.md" \
  --attach "$dir/before.png" --attach "$dir/after.png"
```

If the flag is unavailable, use GitHub's attachment UI or approved image hosting accessible to reviewers. Pin links to the commit when using an existing assets branch. If uploads are blocked, keep the captures locally and report their paths. Omit unresolved local references from the published body.

Check the rendered PR, its base branch and both images. With the CLI, use `gh api -H 'Accept: application/vnd.github.full+json' "repos/graphql/graphiql/issues/$pr" --jq .body_html` to inspect the rendered description and open the attachment links from the saved Markdown. A partial upload can still create or edit the PR. Read the saved body before retrying, then repair only the missing attachments on that PR.
