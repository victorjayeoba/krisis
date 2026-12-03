// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface IERC20 {
    function balanceOf(address) external view returns (uint256);
    function transfer(address, uint256) external returns (bool);
}

interface IUniswapV3Pool {
    function token0() external view returns (address);
    function swap(
        address recipient,
        bool zeroForOne,
        int256 amountSpecified,
        uint160 sqrtPriceLimitX96,
        bytes calldata data
    ) external returns (int256, int256);
}

/// @notice Buys then sells a token on a Uniswap v3 pool inside a call that always reverts,
///         so it measures taxes and whether the token can be sold without moving any funds.
///         Needs a small float of the base token (e.g. WOKB) held by this contract.
contract TradeSim {
    struct Result {
        bool bought;
        bool sold;
        uint16 buyTaxBps;
        uint16 sellTaxBps;
    }

    error SimResult(Result r);
    error Unauthorized();

    uint160 private constant MIN_SQRT = 4295128740;
    uint160 private constant MAX_SQRT = 1461446703485210103287273052203988822378723970341;

    address private activePool;

    function simulate(
        address pool,
        address base,
        uint256 amountIn
    ) external returns (Result memory r) {
        try this.run(pool, base, amountIn) {} catch (bytes memory data) {
            if (data.length == 4 + 128 && bytes4(data) == SimResult.selector) {
                assembly {
                    data := add(data, 4)
                }
                return abi.decode(data, (Result));
            }
        }
    }

    /// @dev Only callable by this contract, always reverts with SimResult.
    function run(address pool, address base, uint256 amountIn) external {
        if (msg.sender != address(this)) revert Unauthorized();
        Result memory r;
        bool baseIs0 = IUniswapV3Pool(pool).token0() == base;
        address token = baseIs0 ? _token1(pool) : IUniswapV3Pool(pool).token0();
        activePool = pool;

        uint256 got;
        (r.bought, r.buyTaxBps, got) = _swap(pool, token, baseIs0, amountIn);
        if (r.bought) (r.sold, r.sellTaxBps, ) = _swap(pool, base, !baseIs0, got);
        revert SimResult(r);
    }

    /// @dev Swaps amountIn of the input side and measures what actually arrived vs what the pool sent.
    function _swap(
        address pool,
        address tokenOut,
        bool zeroForOne,
        uint256 amountIn
    ) private returns (bool ok, uint16 taxBps, uint256 got) {
        uint256 before = IERC20(tokenOut).balanceOf(address(this));
        try
            IUniswapV3Pool(pool).swap(
                address(this),
                zeroForOne,
                int256(amountIn),
                zeroForOne ? MIN_SQRT : MAX_SQRT,
                ""
            )
        returns (int256 d0, int256 d1) {
            got = IERC20(tokenOut).balanceOf(address(this)) - before;
            ok = got > 0;
            taxBps = _taxBps(uint256(-(zeroForOne ? d1 : d0)), got);
        } catch {}
    }

    function uniswapV3SwapCallback(int256 d0, int256 d1, bytes calldata) external {
        if (msg.sender != activePool) revert Unauthorized();
        if (d0 > 0) IERC20(IUniswapV3Pool(msg.sender).token0()).transfer(msg.sender, uint256(d0));
        if (d1 > 0) IERC20(_token1(msg.sender)).transfer(msg.sender, uint256(d1));
    }

    function _token1(address pool) private view returns (address t) {
        (bool ok, bytes memory out) = pool.staticcall(abi.encodeWithSignature("token1()"));
        require(ok);
        t = abi.decode(out, (address));
    }

    function _taxBps(uint256 quoted, uint256 got) private pure returns (uint16) {
        if (quoted == 0 || got >= quoted) return 0;
        return uint16(((quoted - got) * 10_000) / quoted);
    }
}
