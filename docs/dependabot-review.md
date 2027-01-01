# Dependabot reviewer

This repository calls the shared reviewer in [dependency-update-advisor](https://github.com/andrewpucci/dependency-update-advisor) after `CI` completes on a Dependabot PR. Its result is advice: `dependabot-review` must never become a required check.

[Issue #116](https://github.com/andrewpucci/shotplot/issues/116) tracks the adoption, and its trial records belong there.

**Status: rehearsal.** The caller is pinned to `a258af8deb6d8cb6495f4d9023e3510d5aef98f8`, the last revision that posts nothing. Its job fails on every Dependabot PR, by design. Once the rehearsal passes, a separate PR moves the pin to a live revision, which posts one comment and a `dependabot-review` commit status.

## How it runs

| File | Purpose |
| --- | --- |
| `.github/workflows/dependabot-review-caller.yml` | Starts a review when `CI` completes |
| `.github/dependabot-review.json` | Provider, model and disclosure choices, read from `main` |
| `tests/unit/workflows/dependabot-review.test.js` | Fails if the caller or config leaves its approved shape |

The caller has read-only token permissions and passes three named secrets. It never checks out or runs PR code, and uses no artifacts or caches.

## Choices

- **CI workflow: `CI`.** Dependabot PRs also run `Argos`, but the caller can follow only one, and `CI` doesn't depend on an outside service. The reviewer runs whether `CI` passed or failed and doesn't judge the result, so check `CI` separately.
- **Provider and model:** Mistral, `mistral-large-latest`.
- **Source excerpts: off.** No source lines are sent to the model. Turning them on needs the disclosure review in the [adoption contract](https://github.com/andrewpucci/dependency-update-advisor/blob/main/docs/specs/SPEC-repo-adoption.md) first. `sourceRoots` has no effect while they're off.
- **Policy: shared defaults.**
- **Limits: shared defaults.** See [Limits](#limits).

### Limits

The reviewer rejects a PR whole if it has too many changes. The default is 160 at the planned live revision, `8587bb5143ebac1eb946a636ad51293ff18f0cac`, and 128 at the rehearsal revision. On 2026-12-31, the live revision's own inventory code counted the changes at the final head of every Dependabot PR opened here so far:

| PRs | Changes |
| --- | --- |
| 52 opened since February 2026, with `package-lock.json` | Median 3. The largest are #98 (118), #119 (109), #86 (94) and #118 (83). |
| 40 older ones, with `yarn.lock` | The reviewer can't read `yarn.lock`. Comparing those files directly puts the largest, #63, at about 38 packages. |

None is over either default, so the config has no `limits` section and the caller sets no job timeout.

A PR under the limit can still run out of GitHub requests while the reviewer looks up release notes. If a live review ends incomplete for that reason, raise `limits.githubRequests.upstream`. If larger PRs appear, raise `limits.coverage.packetChanges`. The [budget guide](https://github.com/andrewpucci/dependency-update-advisor/blob/main/docs/budget-guide.md) explains both. The contract test holds the config to its approved values, so change them together.

## Inventory, 2026-12-31

- **Dependabot:** `npm` and `github-actions`, both at `/`, weekly on Tuesday at 09:00 America/Los_Angeles. The adoption doesn't change `.github/dependabot.yml`.
- **CI identity:** `CI`, `.github/workflows/ci.yml`, workflow ID 338392210.
- **Existing reviewer:** none. Cloudflare Pages and Socket comment on Dependabot PRs, and neither uses the `dependabot-review` status.
- **Branch rules on `main`:** one ruleset that blocks deletion and force pushes. No status checks are required, and there is no classic branch protection.
- **Lockfile:** every package entry on `main` and on the open Dependabot PRs has a download URL and a hash. Missing ones left another adopter's rehearsal incomplete.
- **Credentials:** workflows used only `ARGOS_TOKEN` before the adoption. The reviewer adds the Actions secrets `llm_api_key`, `review_app_client_id` and `review_app_private_key`.
- **App:** `dependency-update-advisor`, shared with the other adopters. A leaked key reaches every repository the App is installed on.

## Rollback

To stop new reviews at once, run `gh workflow disable dependabot-review-caller.yml`. To stop one that is already running, run `gh run cancel <run-id>`.

To remove the reviewer, merge one PR that deletes the three files listed under [How it runs](#how-it-runs) and this page. Then delete the three secrets, revoke this repository's private key, and remove the repository from the App's installation. Don't uninstall the App while another repository uses it.
