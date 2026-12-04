# Final design verification

Verified on 2026-12-04 against Professor North's two [draft review comments](https://github.com/xschoen-maker/SE-2-Project-Report/pull/3).

| Deliverable | Reviewed draft | Final design |
|---|---|---|
| Feature specs | 17 | 21 |
| Functional requirements | 162 | 208 |
| Gherkin scenario blocks | 78 | 122 |
| Screen views with images | 19 | 58 |
| ADRs | 3 | 8 |
| C4 editable pages | 3 | 3, plus embedded SVG images |

## Verification evidence

- All 21 specs have the required 14 OC Spec Kit sections and unique FR IDs. All 122 scenario blocks contain Given, When and Then.
- 110 API routes have unique method/path ownership and explicit allowed roles and record scopes.
- All referenced local files, screen images and prototype hash anchors resolve.
- `node docs/ui/access-policy.test.cjs` passes 96 assertions covering role denial, allowed routes, restricted actions, sign-out state and landing menus.
- Chrome checks passed 21 forbidden direct-link combinations, all nine allowed sample-account workflows, clerk denial of customer approval and automatic run buttons, and a signed-out manifest direct link.
- Every screen was exported using its permitted sample role. Access denied has its own image. Phone layouts were reviewed during design preparation.

## Acceptance criteria versus implementation

The UI prototype demonstrates role-filtered navigation, action restrictions, direct-link denial and clearing its sample session on sign-out. The sample role selector intentionally simulates different accounts for design review. It is not production authentication. The backend/API, database transaction, physical scanner and load/performance Gherkin criteria are implementation acceptance specifications, not executed backend test results. Their implementation checkboxes remain unchecked.

The UI delivery uses the HTML prototype and PNG screen images retained from the reviewed draft. The course design overview also names Figma; no native Figma artifact is included.

## Course publication sequence

The reviewed changes were committed to design-draft, pushed and merged through PR #3. design-final was then created from the merged main branch. This final verification document accompanies the final pull request and the branch-specific repository link submitted in Canvas.

[Feature index](../features/README.md) · [Review coverage](final-review.md) · [Screen hierarchy](ui/README.md) · [C4 images](Arch_Diagrams/README.md).
