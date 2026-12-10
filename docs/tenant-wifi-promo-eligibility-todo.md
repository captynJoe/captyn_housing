# TODO: Tiered Housing Eligibility for Tenant Wi-Fi Promos

## Goal

Reward tenants who are making documented progress while protecting landlords from unresolved rent arrears and avoiding any implication that a promo grant clears a debt. Housing remains the source of truth for eligibility; Wi-Fi receives the eligibility tier and grant limits.

## Current behavior

Housing returns a binary good-standing result. A tenant must have an active tenancy, matching registered phone and identity, no overdue rent or prior rent arrears, no overdue utility balances, and all agreed rent and utility deposits paid. Any unpaid deposit or overdue utility blocks the full promo. There is no conditional or manager-approved outcome today.

## Eligibility outcomes

- **Eligible:** all standard building requirements are met. The tenant can receive the normal promo grant.
- **Conditional:** identity and active tenancy checks pass, there are no rent arrears, and the tenant meets the building's configured payment-progress rules. Grant a smaller or shorter promo benefit with an explicit limit.
- **Blocked:** identity or tenancy is not verified, rent arrears remain, or the tenant does not meet the building's configured exception rules.

## Non-negotiable checks

- Require an active tenancy and a phone number registered to that tenancy.
- Require the ID or passport supplied on the promo page to match the verified Housing record.
- Never use promo eligibility to mark rent, a deposit, or a utility bill as paid, waive a balance, or alter a ledger.
- Keep rent arrears as a hard blocker. Current rent that is not overdue may remain payable under the building's configured schedule.
- Rate-limit grants and bind them to the verified tenancy and allowed device rules.

## Configurable benefit-of-doubt policy

Let each building configure whether conditional access is offered and its limits. Avoid fixed assumptions such as “small balance” in code. Policy can include:

- Minimum deposit paid as a percentage of the agreed deposit and/or a maximum remaining deposit amount.
- Maximum overdue utility amount and age eligible for an exception.
- Whether a recorded deposit payment plan is accepted, and what counts as an on-time installment.
- A recent-payment lookback period and minimum demonstrated payments or balance reduction.
- Conditional grant duration/data allowance and a once-per-tenancy or cooldown limit.

Payment cooperation must come from recorded payments or an active, unbroken plan. Do not infer it from notes or an unverified claim. If a manager may override a policy, require a reason and record the actor, time, balances, and decision in the audit history.

## Tenant and landlord experience

- The promo page should say whether the tenant is fully eligible, conditionally eligible, or blocked, and explain the outstanding rent, utility, or deposit action without exposing unrelated account details.
- For conditional access, show the grant limit and make clear that the outstanding balance remains due.
- In Housing, expose the eligibility decision, blockers, configured exception rules, and any manager override for review.
- Update the Housing-to-Wi-Fi standing response from a boolean to a tiered decision with safe reason codes and optional grant limits. Keep Housing authoritative; Wi-Fi must not recompute rent or deposit standing.

## Acceptance checks

- Full eligibility is unchanged for a tenant with a verified identity and no overdue rent, utility, or agreed deposit balance.
- A deposit-only or small-utility exception can produce conditional eligibility only when that building's configured rule is met.
- Any rent arrears, identity mismatch, inactive tenancy, or failed payment plan remains blocked.
- Conditional grant creation is limited by the configured amount/duration and tenancy/cooldown rules.
- A promo grant never changes Housing balances or standing.
- Every exception and manual override is auditable, and tenants receive a clear explanation.

## Example to validate

House 43 was recorded with KSh 2,500 paid toward a KSh 5,500 deposit (KSh 3,000 remaining), plus an overdue utility balance of KSh 265 in the recent snapshot. It should not be classified as fully eligible. Conditional eligibility should depend on Village Inn's configured threshold, verified payment history/payment plan, and current utility standing—not a hardcoded judgment that the deposit balance is “small.” Recheck live balances before using this example in a release test.
