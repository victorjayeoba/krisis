"use client";

import { useEffect, useState } from "react";
import type { Address } from "viem";
import { client, erc20Abi, explorer } from "@/lib/chain";

export function TokenName({ address }: { address: Address }) {
  const [name, setName] = useState<string>();
  useEffect(() => {
    Promise.all([
      client.readContract({ address, abi: erc20Abi, functionName: "name" }),
      client.readContract({ address, abi: erc20Abi, functionName: "symbol" }),
    ])
      .then(([n, s]) => setName(`${n} (${s})`))
      .catch(() => setName(undefined));
  }, [address]);
  return (
    <a
      href={explorer("address", address)}
      className="underline decoration-white/20 underline-offset-4 hover:decoration-white"
    >
      {name ? `${name} ` : ""}
      <span className="text-white/50">{`${address.slice(0, 6)}…${address.slice(-4)}`}</span>
    </a>
  );
}
