// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

interface IERC20 {
    function balanceOf(address) external view returns (uint256);
    function transfer(address, uint256) external returns (bool);
    function transferFrom(address, address, uint256) external returns (bool);
    function approve(address, uint256) external returns (bool);
}

interface IV2Router {
    function getAmountsOut(
        uint256 amountIn,
        address[] calldata path
    ) external view returns (uint256[] memory);
    function swapExactTokensForTokensSupportingFeeOnTransferTokens(
        uint256 amountIn,
        uint256 amountOutMin,
        address[] calldata path,
        address to,
        uint256 deadline
    ) external;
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

/// @notice Buys then sells a token on a Uniswap v3 pool or a v2-style router inside a call that always reverts,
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

    /// @dev Caps what a hostile token can burn inside the simulation.
    uint256 private constant SIM_GAS = 3_000_000;

    address private activePool;

    function simulate(
        address pool,
        address base,
        uint256 amountIn
    ) external returns (Result memory) {
        try this.run{gas: SIM_GAS}(pool, base, amountIn) {} catch (bytes memory data) {
            return _decode(data);
        }
    }

    function simulateV2(
        address router,
        address base,
        address token,
        uint256 amountIn
    ) external returns (Result memory) {
        try this.runV2{gas: SIM_GAS}(router, base, token, amountIn) {} catch (bytes memory data) {
            return _decode(data);
        }
    }

    /// @dev Only callable by this contract, always reverts with SimResult.
    function runV2(address router, address base, address token, uint256 amountIn) external {
        if (msg.sender != address(this)) revert Unauthorized();
        Result memory r;
        uint256 got;
        (r.bought, r.buyTaxBps, got) = _swapV2(router, base, token, amountIn);
        if (r.bought) (r.sold, r.sellTaxBps, ) = _swapV2(router, token, base, got);
        revert SimResult(r);
    }

    /// @dev Router swap that tolerates transfer taxes; tax = shortfall vs the router's quote.
    function _swapV2(
        address router,
        address tokenIn,
        address tokenOut,
        uint256 amountIn
    ) private returns (bool ok, uint16 taxBps, uint256 got) {
        address[] memory path = new address[](2);
        (path[0], path[1]) = (tokenIn, tokenOut);
        uint256 quoted;
        try IV2Router(router).getAmountsOut(amountIn, path) returns (uint256[] memory a) {
            quoted = a[1];
        } catch {
            return (false, 0, 0);
        }
        (bool approved, ) = tokenIn.call(
            abi.encodeWithSignature("approve(address,uint256)", router, amountIn)
        );
        if (!approved) return (false, 0, 0);
        uint256 before = IERC20(tokenOut).balanceOf(address(this));
        try
            IV2Router(router).swapExactTokensForTokensSupportingFeeOnTransferTokens(
                amountIn,
                0,
                path,
                address(this),
                block.timestamp
            )
        {
            got = IERC20(tokenOut).balanceOf(address(this)) - before;
            ok = got > 0;
            taxBps = _taxBps(quoted, got);
        } catch {}
    }

    function _decode(bytes memory data) private pure returns (Result memory r) {
        if (data.length == 4 + 128 && bytes4(data) == SimResult.selector) {
            assembly {
                data := add(data, 4)
            }
            r = abi.decode(data, (Result));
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
