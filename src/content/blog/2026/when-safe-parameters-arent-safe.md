---
title: "When Safe Parameters Aren't Safe: Formally Verifying DeFi Setters"
description: 'A Glider query, a Certora spec and a Lean 4 model show that a lending market’s liquidation-parameter checker accepts settings where liquidations grow bad debt, checked against all 32 live markets.'
date: '2026-12-19'
image: './when-safe-parameters-arent-safe-og.png'
tags: ['formal-verification', 'lean4', 'certora', 'glider', 'defi', 'solidity']
authors: ['vielite']
kind: 'post'
---

Lending protocols rely on small pieces of arithmetic (DeFi math) to keep markets safe: a bound on a setter, a ratio in a modifier, an inequality buried in a parameter check. Get one of these slightly wrong, and the protocol might accept configurations that quietly undermine its own safety guarantees.

The tricky part? Most tests never catch it. They test the parameters developers expect to be valid, not the boundaries of what the contract actually permits.

We wanted to build a workflow that could find these assumptions across many contracts, challenge them mathematically, and establish with proof whether they actually hold.

**TLDR / workflow overview:** A Glider query finds a lending market with partial liquidations. A Certora spec showed that its liquidation-parameter checker accepts settings where liquidations make bad debt worse. Lean 4 then explained exactly when the checker fails and checked all 32 deployed markets against the real on-chain parameters. The team acknowledged the checker bug as an accepted risk. The finding was modest; the workflow is the point.

## The workflow

![From a two-line query to proofs about live markets: Glider query, Certora spec, Lean model, live snapshot, proofs on live data](/img/blog/when-safe-parameters-arent-safe/workflow.svg)

## Step 1: Finding partial-liquidation contracts with Glider

The first step was finding smart contracts of interest. Specifically, we were looking for smart contracts with a partial liquidation mechanism. We wrote a very simple Glider query to find our targets and got some interesting results within minutes of running it.

![A Glider query that returns every two-argument liquidate function](/img/blog/when-safe-parameters-arent-safe/fig1-glider-query.png)

_Figure 1: The Glider query that started it all_

A two-argument `liquidate(borrower, amount)` is the signature of partial liquidation: the caller chooses how much debt to repay. That is where liquidation math tends to go wrong, because each call has to leave the position healthier than it found it.

One lending protocol’s `Market.sol` matched. Its `liquidate` lets a liquidator repay up to `liquidationFactorBps` of the debt, pays them collateral plus `liquidationIncentiveBps`, and separately sends `liquidationFeeBps` of collateral to governance. A modifier on the governance setters is supposed to keep those parameters safe (figure 2). That modifier became our target.

![The liquidationParamChecker modifier and the fee setter it guards](/img/blog/when-safe-parameters-arent-safe/fig2-checker.png)

_Figure 2: The parameter checker and one of the setters it guards (excerpt)_

## The bug: the checker guards the wrong inequality

A partial liquidation only helps if it removes less counted collateral than debt. Every unit of debt repaid costs the borrower `1 + incentive + fee` units of collateral, and the protocol counts collateral at the collateral factor `cf`. With B = 10000 basis points:

Write G = D − (cf/B)·C for the bad-debt gap: debt D minus counted collateral C. Repaying r of debt removes r·(B + inc + fee)/B of collateral, so one liquidation changes the gap by:

$$
\Delta G \;=\; r\left(\frac{cf\,(B + inc + fee)}{B^2} - 1\right)
$$

The gap shrinks only when the bracket is negative, which is the safety condition:

$$
cf\,(B + inc + fee) \;<\; B^2
$$

The checker in figure 2 accepts an incentive when:

$$
inc \;<\; \left\lfloor \frac{(B - cf)\,(B + fee)}{cf} \right\rfloor
$$

For an integer inc, inc < ⌊x⌋ holds exactly when inc + 1 ≤ x. Clearing the floor, the checker accepts exactly when:

$$
cf\,(B + inc + fee) + cf \;\le\; B^2 + B\cdot fee
$$

With K = B + inc + fee, the two conditions side by side:

$$
\begin{aligned}
\text{safe:}\quad & cf\,K \;\le\; B^2 - 1 \\
\text{checker:}\quad & cf\,K \;\le\; B^2 - cf + B\cdot fee
\end{aligned}
$$

So the checker gives away B·fee − cf + 1 of extra room. With `fee = 0` it is slightly stricter than the safety condition, which is why it looks correct. Any nonzero fee opens an unsafe window.

Concrete case: cf = 9000, incentive = 1000, fee = 1000. The checker’s bound is 1222, so an incentive of 1000 passes. But 9000 × 12000 = 108,000,000, above 10000² = 100,000,000. A borrower with 100 collateral and 91 debt starts with a bad-debt gap of 1.00. One 50% liquidation leaves a gap of 4.64. Repeating it runs the collateral out while debt remains.

$$
\begin{aligned}
\text{checker:}\quad & \left\lfloor \frac{(10000 - 9000)(10000 + 1000)}{9000} \right\rfloor = 1222 \;>\; 1000 \\
\text{safe?}\quad & 9000 \cdot 12000 = 1.08 \times 10^{8} \;>\; 10^{8} \\
\text{one liquidation:}\quad & \Delta G = 45.5\,(1.08 - 1) = 3.64
\end{aligned}
$$

## Step 2: Writing the property in Certora

Before reading the checker closely, we wrote the safety condition as a Certora spec against `Market.sol`: three definitions, a global invariant, and a focused rule that starts from safe parameters, calls one governance setter, and asserts the market is still safe or the call reverted (figure 3).

![Certora definitions, invariant and setter rule for recoverable liquidation parameters](/img/blog/when-safe-parameters-arent-safe/fig3-certora-spec.png)

_Figure 3: The Certora spec: the safety condition, as an invariant and as a per-setter rule_

The global invariant fails, but its counterexamples are noisy. The focused rule gives clean ones: the prover returned counterexamples for `setLiquidationFeeBps`, `setCollateralFactorBps` and `setLiquidationIncentiveBps`. Two companion rules cover the liquidation itself: a successful `liquidate` reduces debt by exactly `repaidDebt`, and with safe parameters a liquidation removes less counted collateral than debt. The second rule assumes safe parameters, so it checks the liquidation arithmetic in isolation. The bug is upstream, in what the setters let through.

## Step 3: Re-proving it in Lean 4

We took it a step further by rewriting the Certora spec in Lean 4, which let us prove _why_ it fails, prove the fix is sound, and then reuse the same model on live data. We ported the spec’s definitions one-to-one and proved the headline results (figure 4).

![Lean definitions of the safety condition and the checker, with two theorems](/img/blog/when-safe-parameters-arent-safe/fig4-lean-model.png)

_Figure 4: The Lean model mirrors the Certora definitions_

`current_checker_unsound` is discharged with `decide` on the parameters above. The more useful result came from asking when the checker is _right_: `checker_sound_of_fee_zero` proves that with no fee, the checker implies the safety condition. The bug only exists once governance turns a fee on. That one theorem reframed the whole finding, and it set up the next step.

With fee = 0 the checker’s condition is the safety condition plus a margin of cf:

$$
cf\,(B + inc) + cf \;\le\; B^2 \;\Longrightarrow\; cf\,(B + inc) \;<\; B^2
$$

| Theorem                         | Claim                                                                            |
| ------------------------------- | -------------------------------------------------------------------------------- |
| `current_checker_unsound`       | The checker accepts an unsafe configuration                                      |
| `setter_breaks_envelope`        | One `setLiquidationFeeBps(1000)` call moves a safe market to an unsafe one       |
| `checker_sound_of_fee_zero`     | With fee = 0, the checker is correct                                             |
| `fixed_checker_rejects_exploit` | The proposed joint check rejects the bad configuration                           |
| `gap_numerator_lt`              | With safe parameters, each liquidation removes less counted collateral than debt |

## Step 4: Checking all 32 live markets in Lean

Every live market is safe today, and 27 of the 32 are one fee update away from unsafe. We pulled the market list from the protocol registry’s `AddMarket` events, read each market’s parameters at a recent mainnet block with `cast`, and generated a Lean data file from the CSV. Then the proofs run over the real numbers (figure 5).

![Lean theorems quantified over every deployed market](/img/blog/when-safe-parameters-arent-safe/fig5-live-markets.png)

_Figure 5: Theorems over the on-chain snapshot, checked by decide_

`minUnsafeFee` is the smallest fee that breaks the safety condition, and a second theorem proves one basis point less is still safe. Thirty-one markets have a fee of zero, which `checker_sound_of_fee_zero` covers. The five markets with the lowest collateral factors (30–50%) are provably immune: the fee needed would fail the setter’s own `fee + incentive < 10000` check.

$$
\mathrm{minUnsafeFee} \;=\; \left\lceil \frac{B^2}{cf} \right\rceil - B - inc
$$

For the two largest markets (cf = 9200, inc = 400), that is ⌈10⁸ / 9200⌉ − 10000 − 400 = 470 bps. The setter blocks it only when minUnsafeFee + inc ≥ B, which simplifies to:

$$
\left\lceil \frac{B^2}{cf} \right\rceil \;\ge\; 2B \quad\Longleftrightarrow\quad cf \;\le\; \frac{B}{2}
$$

So every market at a 50% collateral factor or lower is immune, whatever its incentive.

| Market collateral         | Collateral factor | Fee that breaks it | Debt (USD) |
| ------------------------- | ----------------- | ------------------ | ---------- |
| Stablecoin LP token A     | 92%               | 4.70%              | 17,989,150 |
| Stablecoin LP vault B     | 92%               | 4.70%              | 6,362,438  |
| Stablecoin LP token C     | 90%               | 6.12%              | 3,322,077  |
| Liquid staked ETH         | 85%               | 7.65%              | 560,346    |
| Wrapped BTC A             | 85%               | 7.65%              | 150,800    |
| Yield-bearing stablecoin  | 90%               | 6.12%              | 105,518    |
| Wrapped BTC B             | 85%               | 7.65%              | 67,872     |
| ETH                       | 85%               | 7.65%              | 45,126     |

About \$28.6M of debt sits in markets where a 5–8% fee, accepted by the on-chain checker, would make liquidations grow bad debt. Markets with under \$40,000 of debt are left out of the table.

Every result in this post is checked by the Lean kernel, and none relies on anything beyond Lean’s standard axioms (figure 6).

![Terminal output: lake build succeeds and #print axioms lists only standard axioms](/img/blog/when-safe-parameters-arent-safe/fig6-axioms.png)

_Figure 6: The whole development builds, and every headline theorem uses only standard axioms_

## Disclosure: accepted risk

We reported the checker bug as High. The team acknowledged it as an accepted risk and gave permission to publish this write-up. Looking back, accepted risk is a fair call.

The codebase was still worth the time. Two other bugs we found in the same protocol this year paid out \$4,000 in bounties.

- **It needs governance to act.** Every live market has a fee of zero, and only a governance fee update can open the unsafe window.
- **The checker was built for a different goal.** It was designed to stop borrowers profiting from liquidating themselves, not to guarantee that liquidations shrink bad debt.
- **Governance can do worse anyway.** A team that controls the oracle and collateral factor has bigger levers than the liquidation fee.

The live-market proofs would have made the report sharper. Instead of “governance could set this”, they give the exact fee per market and show no market is exposed today.

## What we’d take away from the workflow

1. **Query for mechanisms, not protocols.** A two-line Glider query for `liquidate(borrower, amount)` surfaced the right contract. The signature encoded the risk.
2. **Write the property before reading the defence.** Stating the safety condition first made the checker’s mismatch obvious. Reading the checker first would have anchored us on its formula.
3. **Use Certora to find, Lean to understand.** The prover found the counterexamples fast. Lean answered the questions it could not: when is the checker right, which markets are exposed, and by how much.
4. **Prove things about the live chain, not just the code.** Generating Lean data from an on-chain snapshot turned an abstract bug into exact per-market thresholds, and it showed no market is exposed today.
5. **Expect “accepted risk” for governance-gated bugs.** The proofs still pay off: they make the report precise, and they become regression checks if the code changes.

## Team’s response

![The team’s reply, with the sender’s name and avatar redacted: "My understanding is that it's by design or at the very least not worth a adjusting for us (would require sunsetting all our lending protocol markets and relaunching them) because so long as governance sets the parameters this is an accepted risk"](/img/blog/when-safe-parameters-arent-safe/fig7-team-response.png)

_Figure 7: The team’s response, with the sender’s identity redacted_
