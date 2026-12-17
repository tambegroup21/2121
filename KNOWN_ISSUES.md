# TambeOS — Known Issues (`KNOWN_ISSUES.md`)

| ID | Area | Description | Severity | Workaround / Next Step |
| :--- | :--- | :--- | :--- | :--- |
| KI-001 | Invited Team Members | Adding a member seat creates an `invited` record in `organizations/{orgId}/members/{uid}`; email invite delivery & token acceptance flow are not yet built. | Medium | Owner can inspect/update role in Team & Support; full invite token email flow is in backlog. |
| KI-002 | Subscription Billing | Paid tier selection activates a 30-day explicit-consent trial without executing live payment gateway checkout (Razorpay/Stripe webhook endpoints are `Not Started`). | Medium | Explicitly disclosed in UI; no charges are ever attempted without provider webhook verification. |
| KI-003 | Multi-Organization Member Queries | `listUserOrganizations(uid)` currently queries organizations where `ownerId == uid`. Non-owner team members invited via UID need a `collectionGroup('members')` lookup or user org membership index in a future sprint. | Medium | Add indexed `orgIds` or `collectionGroup('members')` query + rule validation in next backend increment. |
