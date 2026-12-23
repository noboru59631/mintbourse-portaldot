// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./StudioToken.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/math/Math.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice Independent constant-product AMM for two exact MintBourse StudioToken contracts.
/// @dev Testnet-only; no privileged owner, external router, native coin, or upgrade path.
contract MintBoursePool is ReentrancyGuard {
    using SafeERC20 for IERC20;
    uint256 public constant TESTNET_CHAIN_ID = 420420777;
    uint256 public constant FEE_BPS = 30;
    uint256 private constant BPS = 10000;
    uint256 private constant MAX_RESERVE = 1e30;
    address public token0;
    address public token1;
    uint256 public reserve0;
    uint256 public reserve1;
    uint256 public totalShares;
    mapping(address => uint256) public shares;

    event LiquidityAdded(address indexed provider, uint256 amount0, uint256 amount1, uint256 sharesMinted);
    event LiquidityRemoved(address indexed provider, uint256 amount0, uint256 amount1, uint256 sharesBurned);
    event Swap(address indexed trader, address indexed tokenIn, uint256 amountIn, uint256 amountOut);

    constructor(address a, address b) {
        require(block.chainid == TESTNET_CHAIN_ID, "Testnet only");
        require(a != b && a != address(0) && b != address(0), "Invalid pair");
        // Only the exact locally tested fixed-supply token implementation is accepted.
        // This prototype does not claim a security audit.
        bytes32 expected = keccak256(type(StudioToken).runtimeCode);
        require(a.codehash == expected && b.codehash == expected, "Unsupported token code");
        token0 = a;
        token1 = b;
    }

    modifier beforeDeadline(uint256 deadline) {
        require(block.timestamp <= deadline, "Expired");
        _;
    }

    function quoteAdd(uint256 max0, uint256 max1) public view returns (uint256 a0, uint256 a1, uint256 minted) {
        require(max0 > 0 && max1 > 0 && max0 <= MAX_RESERVE && max1 <= MAX_RESERVE, "Invalid amount");
        if (totalShares == 0) {
            a0 = max0; a1 = max1;
            minted = Math.sqrt(a0 * a1);
        } else {
            // Round the required deposit up so the existing LPs are not diluted.
            minted = Math.min(Math.mulDiv(max0, totalShares, reserve0), Math.mulDiv(max1, totalShares, reserve1));
            a0 = Math.mulDiv(minted, reserve0, totalShares, Math.Rounding.Ceil);
            a1 = Math.mulDiv(minted, reserve1, totalShares, Math.Rounding.Ceil);
        }
        require(a0 > 0 && a1 > 0 && minted > 0, "Amount too small");
        require(a0 <= max0 && a1 <= max1 && reserve0 + a0 <= MAX_RESERVE && reserve1 + a1 <= MAX_RESERVE, "Reserve limit");
    }

    function addLiquidity(uint256 max0, uint256 max1, uint256 minShares, uint256 deadline)
        external nonReentrant beforeDeadline(deadline) returns (uint256 minted)
    {
        (uint256 a0, uint256 a1, uint256 m) = quoteAdd(max0, max1);
        require(minShares > 0 && m >= minShares, "Share slippage");
        _pull(token0, a0); _pull(token1, a1);
        reserve0 += a0; reserve1 += a1;
        totalShares += m; shares[msg.sender] += m;
        emit LiquidityAdded(msg.sender, a0, a1, m);
        return m;
    }

    function quoteRemove(uint256 amountShares) public view returns (uint256 a0, uint256 a1) {
        require(amountShares > 0 && amountShares <= totalShares, "Invalid shares");
        a0 = Math.mulDiv(amountShares, reserve0, totalShares);
        a1 = Math.mulDiv(amountShares, reserve1, totalShares);
        require(a0 > 0 && a1 > 0, "Amount too small");
    }

    function removeLiquidity(uint256 amountShares, uint256 min0, uint256 min1, uint256 deadline)
        external nonReentrant beforeDeadline(deadline) returns (uint256 a0, uint256 a1)
    {
        require(shares[msg.sender] >= amountShares, "Insufficient shares");
        (a0, a1) = quoteRemove(amountShares);
        require(min0 > 0 && min1 > 0 && a0 >= min0 && a1 >= min1, "Withdrawal slippage");
        shares[msg.sender] -= amountShares; totalShares -= amountShares;
        reserve0 -= a0; reserve1 -= a1;
        IERC20(token0).safeTransfer(msg.sender, a0);
        IERC20(token1).safeTransfer(msg.sender, a1);
        emit LiquidityRemoved(msg.sender, a0, a1, amountShares);
    }

    function quoteSwap(address tokenIn, uint256 amountIn) public view returns (uint256 amountOut) {
        require(tokenIn == token0 || tokenIn == token1, "Invalid token");
        (uint256 rIn, uint256 rOut) = tokenIn == token0 ? (reserve0, reserve1) : (reserve1, reserve0);
        require(amountIn > 0 && rIn > 0 && rOut > 0 && amountIn <= MAX_RESERVE - rIn, "Invalid swap");
        uint256 effective = amountIn * (BPS - FEE_BPS);
        amountOut = Math.mulDiv(effective, rOut, rIn * BPS + effective);
        require(amountOut > 0 && amountOut < rOut, "Amount too small");
    }

    function swap(address tokenIn, uint256 amountIn, uint256 minOut, uint256 deadline)
        external nonReentrant beforeDeadline(deadline) returns (uint256 amountOut)
    {
        amountOut = quoteSwap(tokenIn, amountIn);
        require(minOut > 0 && amountOut >= minOut, "Swap slippage");
        _pull(tokenIn, amountIn);
        if (tokenIn == token0) {
            reserve0 += amountIn; reserve1 -= amountOut;
            IERC20(token1).safeTransfer(msg.sender, amountOut);
        } else {
            reserve1 += amountIn; reserve0 -= amountOut;
            IERC20(token0).safeTransfer(msg.sender, amountOut);
        }
        emit Swap(msg.sender, tokenIn, amountIn, amountOut);
    }

    function _pull(address token, uint256 amount) private {
        uint256 beforeBalance = IERC20(token).balanceOf(address(this));
        IERC20(token).safeTransferFrom(msg.sender, address(this), amount);
        require(IERC20(token).balanceOf(address(this)) - beforeBalance == amount, "Unexpected transfer");
    }
}
