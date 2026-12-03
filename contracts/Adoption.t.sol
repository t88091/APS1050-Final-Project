// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "./Adoption.sol";

// Hardhat 3 Solidity test (replaces Truffle's test/TestAdoption.sol).
// Every public function starting with "test" is run; a revert means failure.
// Run with: npx hardhat test solidity
contract AdoptionTest {
  Adoption adoption;

  // The id of the pet that will be used for testing
  uint expectedPetId = 8;

  // The expected owner of the adopted pet is this contract
  address expectedAdopter = address(this);

  // Runs before each test: deploy a fresh contract and adopt the pet
  function setUp() public {
    adoption = new Adoption();
    adoption.adopt(expectedPetId);
  }

  // Testing the adopt() function
  function testUserCanAdoptPet() public {
    uint returnedId = adoption.adopt(expectedPetId);

    require(returnedId == expectedPetId, "Adoption of the expected pet should match what is returned.");
  }

  // Testing retrieval of a single pet's owner
  function testGetAdopterAddressByPetId() public view {
    address adopter = adoption.adopters(expectedPetId);

    require(adopter == expectedAdopter, "Owner of the expected pet should be this contract");
  }

  // Testing retrieval of all pet owners
  function testGetAdopterAddressByPetIdInArray() public view {
    // Store adopters in memory rather than contract's storage
    address[16] memory adopters = adoption.getAdopters();

    require(adopters[expectedPetId] == expectedAdopter, "Owner of the expected pet should be this contract");
  }

  // Adopting a pet id outside 0-15 must revert
  function testInvalidPetIdReverts() public {
    try adoption.adopt(16) {
      revert("adopt(16) should have reverted");
    } catch {}
  }
}
