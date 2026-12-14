export const CONTRACT = "0x5437D1621910FeECC360422436a366c497D3F446";
export const OPERATOR = "0x5ca25dEE4373049BC99767Ea64644FC97a2b9CF0";
export const EXPLORER = "https://explorer-studio.genlayer.com";
export const VALIDATORS = ["stakebond-val-a", "stakebond-val-b"];
export const CLAIMS = [
  { id: "stakebond-claim-1", title: "Claim 1 · validator A primed itself while its node was offline" },
  { id: "stakebond-claim-2", title: "Claim 2 · alleged double-sign at height 944500" },
];
export const STEPS = [
  ["Register", "The operator seals a validator's staking conduct rules together with the exact bond amount and a defense window. A snapshot hash pins the rules, bond and window on-chain."],
  ["Post bond", "The registered validator address posts exactly the registered bond. The contract holds it in escrow."],
  ["File claim", "Any challenger except the validator files a claim citing a verbatim rule clause, a requested slash in basis points (1–10000) and an evidence brief."],
  ["Defend", "The validator — or the operator on its behalf — submits a defense brief inside the defense window."],
  ["Adjudicate", "Validator LLMs return UPHELD, PARTIAL or REJECTED with slash_bps, a verbatim quote from the evidence record and a verbatim clause from the sealed rules. Validators must agree on (outcome, slash_bps)."],
  ["Settle", "In the same transaction, held × slash_bps ÷ 10000 is paid to the challenger with zero-before-transfer accounting. A rejected claim locks its fingerprint against re-filing."],
  ["Withdraw", "Once the operator closes the registration with no open claims, the validator withdraws the remaining bond exactly once."],
];
export const TXS = [
  ["Deploy StakeBond","0xca6c291cdb95ca1cd204d3e0d4cc05e4c16fe926d3e819191b9e6cc530641bfd","flow","FINALIZED · stakebond-v1"],
  ["Register validator A (rules sealed, 0.05 GEN bond, 120s defense window)","0x5d3b6b40c8a010be7d404b525b27902565de3c32512801e0b0e666f471018183","flow","REGISTERED"],
  ["Post bond A 0.05 GEN","0xdb0952968b2881aa0d9d87f0b12f94c47729581576a933a84e712b03b961040b","flow","BONDED · held = bond"],
  ["File claim 1 — priming while offline, 2500 bps requested","0xe30aa8f0e7260ec70e403749172920872e3a45289625c220dc79b60caf20aa4b","flow","OPEN"],
  ["Close A with open claim","0x4f304cfa743a8ba7d94db888f9cc8417302850a0a2bb2dc12f4190a2e32438fb","negative","REJECTED · state unchanged"],
  ["Withdraw A with open claim","0xff7b4e5e76ae048b30b969228b98047add31d5c1a85e405e3273b316febc79cf","negative","REJECTED · state unchanged"],
  ["Submit defense 1 (automation during restart, leniency plea)","0x3e256ec06bc3e220b99b4b44692911661a30773453dee0a4ca8313d7b7faa2db","flow","Defense recorded"],
  ["Adjudicate claim 1 by consensus","0x67ae7cfbca04c76313a17eb96def1bf403aafdc26d6acbcc02f4bd6ece884d04","verdict","UPHELD · 2500 bps · 0.0125 GEN to challenger"],
  ["Adjudicate claim 1 replay","0xcaccaa469c59a1a80019d6a6588c685f650da44dafc3ecca5bd116111eccf391","negative","REJECTED · verdict sealed"],
  ["Register validator B (0.03 GEN bond, 0s defense window)","0x5d72c006ff40a4e19132ee4fcb6a48f24bb1f2d746aeaabb384c36f026150dfb","flow","REGISTERED"],
  ["Post bond B 0.03 GEN","0xea855ba92f23b7f5fbf035b1101233481b6191b272af76fa56b4112b076def56","flow","BONDED · held = bond"],
  ["File claim 2 — alleged double-sign, 5000 bps requested","0xfa67916b7d2d93dd59a045088941678cef88ee6f48e9521623706b52cb265d26","flow","OPEN"],
  ["Adjudicate claim 2, no defense (window passed)","0xcc37d20c2503986e532e1a4e1c4b526b0c28e9bef8565b96492ce3595223130b","verdict","REJECTED · 0 bps · held unchanged"],
  ["Refile rejected fingerprint","0x8a7e844c0ce3882ad5a2551bd7c459da7f3872b0eb9cea6617ae15868a7c1b8b","negative","REJECTED · no new claim"],
  ["Close registration A","0x8b24adc9b593d809306159cd54f311876cbaf88bbafdaea2a80e8fe254eaa5f5","flow","CLOSED"],
  ["Withdraw bond A remainder 0.0375 GEN","0x861485ec5dd9127eb93627d167bf7cd140f3af90738d30d6d9c1267c516ab625","flow","WITHDRAWN · conserved"],
  ["Withdraw A replay","0x59a20fbb5053284643cd818b50a4199b4228e158f6f1fd7c5917c1520a77a4e1","negative","REJECTED · exactly once"],
  ["Close registration B","0x8ec78475e75963f62c7c85266fb1d78e23644c69c9ad5a25c1e60fcd1bc182cd","flow","CLOSED"],
  ["Withdraw bond B full 0.03 GEN","0x09db105a75cfcf669e3fe783783e1262a7efebcf31f0d6ea87db03901a6b2a4f","flow","WITHDRAWN · conserved"],
  ["Withdraw B replay","0x2ef5bba80b69e9bac5554dfd386a564a4abcbf765107ac4a1d7c6df78840e746","negative","REJECTED · exactly once"],
];
