import { readFile } from 'node:fs/promises';

import { describe, expect, it } from 'vitest';

const readGitHubFile = (path) => readFile(new URL(`../../../.github/${path}`, import.meta.url), 'utf8');

const APPROVED_CALLER = `name: Dependabot review caller

on:
  workflow_run:
    workflows: [CI]
    types: [completed]

permissions:
  actions: read
  contents: read
  pull-requests: read

jobs:
  review:
    uses: andrewpucci/dependency-update-advisor/.github/workflows/dependabot-review.yml@<full-sha>
    with:
      ci_workflow: .github/workflows/ci.yml
    secrets:
      llm_api_key: \${{ secrets.llm_api_key }}
      review_app_client_id: \${{ secrets.review_app_client_id }}
      review_app_private_key: \${{ secrets.review_app_private_key }}
`;

describe('shared Dependabot reviewer', () => {
  it('is called only in the approved shape, pinned to a full commit SHA', async () => {
    const caller = await readGitHubFile('workflows/dependabot-review-caller.yml');

    // This job receives credentials, so any change to it needs review: compare the whole file.
    // The pin itself is left out so that a re-pin doesn't have to change this test.
    expect(caller.replace(/@[a-f0-9]{40}$/m, '@<full-sha>')).toBe(APPROVED_CALLER);
  });

  it('follows a workflow that runs on pull requests under the name the caller listens for', async () => {
    const workflow = await readGitHubFile('workflows/ci.yml');

    // Renaming the workflow would silently stop every review.
    expect(workflow).toMatch(/^name: CI$/m);
    expect(workflow).toMatch(/^ {2}pull_request:$/m);
  });

  it('uses the approved provider, model and default limits, and sends no source excerpts', async () => {
    const config = JSON.parse(await readGitHubFile('dependabot-review.json'));

    expect(config).toEqual({
      version: 1,
      analysis: { provider: 'mistral', model: 'mistral-large-latest' },
      context: { sourceRoots: ['src'], sendSourceExcerptsToModel: false },
    });
  });
});
