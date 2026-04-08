## pyth oracle 

- descrption: The query flags functions that calls standard oracle functions without any freshness check or timestamp validation, it focuses on pyth oracles.

- link: https://r.xyz/glider-query-database/query/691d0fd17d64e4dbe656110d


## broken cei eip712/115

- description: Identifies main-contract functions in NFT contracts derived from ERC721 or ERC1155 that invoke `safeTransferFrom` or `safeTransfer` in execution paths lacking common reentrancy guards such as `nonReentrant` or `noReentrancy`. The query starts from transfer primitives, walks upward to their caller functions, and keeps only functions that recursively perform NFT transfer operations. For each candidate, it inspects the transfer instruction and checks whether a state-changing action occurs after the transfer, including storage writes or external calls excluding events. This highlights functions that may violate the Checks-Effects-Interactions pattern by performing NFT transfers before important effects are finalized, which can expose unstake, redeem, claim, withdraw, or similar flows to reentrancy or inconsistent-state risks through ERC721/ERC1155 receiver hooks.

- link: https://r.xyz/glider-query-database/query/691ec2c37d64e4dbe6561293

## Missing slippage parameters for swaps with Curve finance pools

-       @description Identifies public or external functions in the main contract that interact with Curve-style pool operations such as `exchange`, `exchange_underlying`, `add_liquidity`, `remove_liquidity`, and related liquidity removal paths, but do not expose a user-configurable slippage bound through common minimum-output or maximum-input parameters. The query checks function arguments against a broad set of generic and Curve-specific slippage parameter names, then keeps only functions whose execution path also involves `safeTransferFrom` or `safeTransfer`, indicating tokenized asset movement as part of the flow. This is intended to surface entry points where users may be exposed to unfavorable execution, MEV, or price movement because the function routes assets into Curve pool interactions without enforcing explicit caller-provided slippage protection.


link : https://r.xyz/glider-query-database/query/69622fea528d1efb51ffee53


