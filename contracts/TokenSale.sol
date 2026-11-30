// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable2Step.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice Testnet-only educational crowdsale, with prefunded inventory.
/// @dev ISL and ETH both have 18 decimals; rate = whole ISL per ETH.
contract TokenSale is Ownable2Step, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;
    IERC20 public immutable token;
    uint256 public rate;
    uint256 public weiRaised;
    uint256 public tokensSold;
    bool public saleClosed;
    mapping(address => uint256) public purchasedTokens;
    event TokensPurchased(address indexed buyer, uint256 ethAmount, uint256 tokenAmount);
    event RateUpdated(uint256 oldRate, uint256 newRate);
    event ETHWithdrawn(address indexed recipient, uint256 amount);
    event InventoryAdded(address indexed sender, uint256 amount);
    event UnsoldTokensWithdrawn(address indexed recipient, uint256 amount);
    event SaleClosed();

    constructor(IERC20 token_, uint256 rate_) Ownable(msg.sender) {
        require(address(token_).code.length > 0, "Invalid token");
        require(block.chainid == 1337 || block.chainid == 11155111, "Test networks only");
        require(rate_ > 0 && rate_ <= 1_000_000, "Invalid rate");
        token = token_;
        rate = rate_;
    }
    function availableTokens() public view returns (uint256) {
        return token.balanceOf(address(this));
    }
    function quote(uint256 weiAmount) public view returns (uint256) {
        return weiAmount * rate;
    }
    function buyTokens() external payable nonReentrant whenNotPaused {
        _buy(0);
    }
    function buyTokensWithMinimum(uint256 minimumTokens) external payable nonReentrant whenNotPaused {
        require(minimumTokens > 0, "Invalid minimum");
        _buy(minimumTokens);
    }
    function _buy(uint256 minimumTokens) private {
        require(!saleClosed, "Sale closed");
        require(msg.value > 0, "Zero ETH");
        uint256 amount = quote(msg.value);
        require(amount >= minimumTokens, "Rate changed");
        require(amount <= availableTokens(), "Insufficient inventory");
        weiRaised += msg.value;
        tokensSold += amount;
        purchasedTokens[msg.sender] += amount;
        token.safeTransfer(msg.sender, amount);
        emit TokensPurchased(msg.sender, msg.value, amount);
    }
    function addInventory(uint256 amount) external onlyOwner nonReentrant {
        require(!saleClosed && amount > 0, "Invalid inventory");
        token.safeTransferFrom(msg.sender, address(this), amount);
        emit InventoryAdded(msg.sender, amount);
    }
    function setRate(uint256 newRate) external onlyOwner {
        require(!saleClosed && newRate > 0 && newRate <= 1_000_000, "Invalid rate");
        emit RateUpdated(rate, newRate);
        rate = newRate;
    }
    function pause() external onlyOwner { _pause(); }
    function unpause() external onlyOwner { require(!saleClosed, "Sale closed"); _unpause(); }
    function closeSale() external onlyOwner {
        require(!saleClosed, "Sale closed");
        saleClosed = true;
        emit SaleClosed();
    }
    function withdrawETH() external onlyOwner nonReentrant {
        uint256 amount = address(this).balance;
        require(amount > 0, "No ETH");
        address recipient = owner();
        (bool ok,) = payable(recipient).call{value: amount}("");
        require(ok, "ETH transfer failed");
        emit ETHWithdrawn(recipient, amount);
    }
    function withdrawUnsoldTokens() external onlyOwner nonReentrant {
        require(saleClosed, "Close sale first");
        uint256 amount = availableTokens();
        require(amount > 0, "No tokens");
        token.safeTransfer(owner(), amount);
        emit UnsoldTokensWithdrawn(owner(), amount);
    }
    function renounceOwnership() public override onlyOwner { revert("Ownership required"); }
}
