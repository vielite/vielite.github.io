import brokenCeiCover from '../../approved/Screenshot From 2026-04-07 19-53-36.png'
import pythFreshnessCover from '../../approved/Screenshot From 2026-04-07 19-54-13.png'
import erc4626CoreCover from '../../approved/Pasted image.png'
import curveSlippageCover from '../../approved/Pasted image (2).png'
import erc4626PauseCover from '../../approved/Pasted image (3).png'

export const GLIDER_QUERIES = [
  {
    slug: 'broken-cei-pattern-with-token-transfers',
    title:
      'Broken CEI pattern with token transfers in ERC1155/ERC721 contracts',
    image: brokenCeiCover,
    tags: ['ethereum', 're-entrancy', 'rare'],
    description:
      'Finds ERC721/ERC1155 entry points that perform NFT transfers before critical effects are finalized, surfacing CEI violations that can expose unstake, redeem, claim, or withdraw flows to receiver-hook reentrancy and inconsistent state.',
    link: 'https://r.xyz/glider-query-database/query/691ec2c37d64e4dbe6561293',
  },
  {
    slug: 'pyth-oracle-prices-not-validated-for-freshness',
    title: 'Pyth oracle prices are not validated for freshness',
    image: pythFreshnessCover,
    tags: ['ethereum', 'oracles', 'rare'],
    description:
      'Flags code paths that call standard Pyth oracle functions without checking freshness or validating timestamps.',
    link: 'https://r.xyz/glider-query-database/query/691d0fd17d64e4dbe656110d',
  },
  {
    slug: 'missing-slippage-parameters-in-erc4626-core-functions',
    title: 'Missing slippage parameters in ERC-4626 core functions',
    image: erc4626CoreCover,
    tags: ['ethereum', 'erc4626', 'rare'],
  },
  {
    slug: 'missing-slippage-parameters-for-swaps-with-curve-finance-pools',
    title: 'Missing slippage parameters for swaps with Curve Finance pools',
    image: curveSlippageCover,
    tags: ['ethereum', 'oracles', 'uncommon'],
    description:
      'Identifies external entry points that route assets into Curve-style pool operations without exposing caller-controlled slippage bounds, highlighting flows vulnerable to bad execution, MEV, or price movement.',
    link: 'https://r.xyz/glider-query-database/query/69622fea528d1efb51ffee53',
  },
  {
    slug: 'erc4626-max-functions-do-not-account-for-pause-freezing',
    title: "ERC-4626 max* functions don't account for pause/freezing",
    image: erc4626PauseCover,
    tags: ['ethereum', 'erc4626', 'rare'],
  },
]
