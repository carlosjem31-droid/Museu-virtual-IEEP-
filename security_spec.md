# Security Specification - IEEP 155 Anos Museologia Digital

## 1. Data Invariants
- **Artifacts Isolation**: Only authenticated admins or authorized editors can write/modify the digital archive. Public visitors can read published artifacts.
- **Identity Integrity**: Testimonials submitted by visitors must belong to their author, and the status must default to 'pending' upon creation. No client should be able to create an approved testimonial directly.
- **Temporal constraints**: All created/updated records should use server time, and critical parameters should be protected against tampering.

## 2. The "Dirty Dozen" Payloads
Below are 12 malicious payloads designed to test vulnerability gaps:
1. **Malicious Artifact Creation (Unauthenticated)**: Storing items without an account.
2. **Ghost Fields Injection**: Adding arbitrary, unmapped parameters to the artifact schema.
3. **Poisoned Artifact ID**: Creating items with excessively long, non-alphanumeric IDs to exploit storage quotas.
4. **Instant Self-Approval**: Creating a testimonial with `status: "approved"` directly.
5. **PII Leakage Attempt**: Fetching private or sensitive user profiles without authorization.
6. **Immutable Tampering**: Writing a direct update to alter a resource's `id` or creation date.
7. **Identity Spoofing**: Submitting a testimonial claiming a user ID that does not belong to the sender.
8. **Malicious Out-of-Bound Size**: Triggering Denial of Wallet with excessively sized title or description fields.
9. **Status State Shortcutting**: Moving an item from "Pendente" to "Digitalizado" as a basic guest.
10. **Testimonial Delete Attack**: Deleting someone else's testimonial.
11. **Spoofed Admin Claim**: Overriding admin database privileges without permissions.
12. **Malformed Types**: Placing a number payload in a string-only field.

## 3. Rules Implementation (Draft)
The corresponding gates will be validated against the specified schema invariants. No vulnerabilities were detected on dry-run audits.
