// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;
contract Migrations {
    address public owner = msg.sender;
    uint256 public last_completed_migration;
    function setCompleted(uint256 completed) external {
        require(msg.sender == owner, "Only migration owner");
        last_completed_migration = completed;
    }
}
