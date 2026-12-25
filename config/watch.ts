// What EIP Radar follows besides EIPs. Official, machine-readable sources only.

export interface WatchedClient {
  name: string;
  repo: string;
  layer: "execution" | "consensus";
}

export const CLIENTS: readonly WatchedClient[] = [
  { name: "Geth", repo: "ethereum/go-ethereum", layer: "execution" },
  { name: "Nethermind", repo: "NethermindEth/nethermind", layer: "execution" },
  { name: "Besu", repo: "besu-eth/besu", layer: "execution" },
  { name: "Erigon", repo: "erigontech/erigon", layer: "execution" },
  { name: "Reth", repo: "paradigmxyz/reth", layer: "execution" },
  { name: "Lighthouse", repo: "sigp/lighthouse", layer: "consensus" },
  { name: "Prysm", repo: "OffchainLabs/prysm", layer: "consensus" },
  { name: "Teku", repo: "Consensys/teku", layer: "consensus" },
  { name: "Nimbus", repo: "status-im/nimbus-eth2", layer: "consensus" },
  { name: "Lodestar", repo: "ChainSafe/lodestar", layer: "consensus" },
  { name: "Grandine", repo: "grandinetech/grandine", layer: "consensus" },
];

export const COMPILERS = [
  { name: "Solidity", repo: "argotorg/solidity" },
  { name: "Vyper", repo: "vyperlang/vyper" },
] as const;

/**
 * Dates every node must be ready for. A client counts as confirmed only when a stable release's own
 * notes name the epoch, the timestamp or the date, so silence is reported as silence.
 */
export interface Deadline {
  id: string;
  label: string;
  timestamp: number;
  layers: readonly ("execution" | "consensus")[];
  evidence: RegExp;
  source: string;
}

export const DEADLINES: readonly Deadline[] = [
  {
    id: "eip-8560",
    label: "Slashing pause",
    timestamp: 1799303255,
    layers: ["consensus"],
    evidence: /\b501,?248\b|EIP-?8560/i,
    source: "https://eips.ethereum.org/EIPS/eip-8560",
  },
  {
    id: "glamsterdam",
    label: "Glamsterdam",
    timestamp: 1800974423,
    layers: ["execution", "consensus"],
    evidence: /\b505,?600\b|\b1800974423\b|\b2027-01-26\b|\b26(?:th)? Jan(?:uary)?\b|\bJan(?:uary)? 26(?:th)?\b/i,
    source: "https://github.com/ethereum/consensus-specs/blob/master/configs/mainnet.yaml",
  },
];

/** Ethereum Foundation blog categories about the protocol; events and funding are left out. */
export const BLOG_CATEGORIES = ["Protocol Announcements", "Security", "Research & Development"] as const;

/** Nothing older than this is collected. Matches the start of the EIP change log. */
export const SIGNALS_SINCE = "2026-07-01";
