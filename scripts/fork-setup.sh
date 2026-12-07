#!/usr/bin/env bash
# Deploys Krisis onto a running local X Layer fork and seeds demo data for the app.
# Start the fork first:  anvil --fork-url https://rpc.xlayer.tech --port 8547 --gas-limit 210000000
set -euo pipefail
cd "$(dirname "$0")/../contracts"
R=${RPC:-http://127.0.0.1:8547}
A=0x7777000000000000000000000000000000000d02
BEM=0x60e62Efa9405d6873C5deaBD4E6CC91c25363952
POOL=0x2CcF8aa17F5DF9Fb5D51C9de12135a913fF29f7A
rpc() { cast rpc "$@" --rpc-url "$R" >/dev/null; }

rpc anvil_setBalance $A 0x56bc75e2d63100000
rpc anvil_setBalance $POOL 0xde0b6b3a7640000
rpc anvil_impersonateAccount $POOL
cast send $BEM "transfer(address,uint256)" $A 20000000 --from $POOL --unlocked --rpc-url "$R" >/dev/null
rpc anvil_impersonateAccount $A

export DEPLOY_FILE=deployments/fork.json
forge script script/Deploy.s.sol --rpc-url "$R" --unlocked --sender $A --broadcast --slow | grep -E "processor:|guard:|market:|seed score:"
FORK_DEMO=true forge script script/Seed.s.sol --rpc-url "$R" --unlocked --sender $A --broadcast --slow | grep -E "flagged"
(cd ../apps/site && node scripts/sync.ts)
