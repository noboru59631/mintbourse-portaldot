// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;
import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @notice Fixed supply ERC-20. No owner, mint, pause, upgrade or transfer tax.
contract StudioToken is ERC20 {
    constructor(string memory tokenName, string memory tokenSymbol, uint256 initialSupply)
        ERC20(tokenName, tokenSymbol)
    {
        require(bytes(tokenName).length > 0 && bytes(tokenName).length <= 64, "Invalid name");
        require(bytes(tokenSymbol).length >= 2 && bytes(tokenSymbol).length <= 12, "Invalid symbol");
        require(initialSupply > 0 && initialSupply <= 1e30, "Invalid supply");
        _mint(msg.sender, initialSupply);
    }
}
