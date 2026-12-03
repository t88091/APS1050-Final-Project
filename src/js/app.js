// Pet Shop front end with ethers.js v6 (ported from web3.js v4, which was retired in 2025).
// Lines marked "ethers:" are the ones that differ from the web3.js version (see Web3_vs_ethers.txt).

// Hardhat local node (`npx hardhat node`) defaults
const HARDHAT_RPC_URL = 'http://127.0.0.1:8545';
const HARDHAT_CHAIN_ID = 31337;

App = {
  provider: null,   // ethers: a Provider (reads the chain) instead of a web3 object
  contract: null,

  init: async function() {
    // Load pets from pets.json and render cards
    const pets = await $.getJSON('pets.json');
    const petsRow = $('#petsRow');
    const petTemplate = $('#petTemplate');

    for (let i = 0; i < pets.length; i++) {
      petTemplate.find('.panel-title').text(pets[i].name);
      petTemplate.find('img').attr('src', pets[i].picture);
      petTemplate.find('.pet-breed').text(pets[i].breed);
      petTemplate.find('.pet-age').text(pets[i].age);
      petTemplate.find('.pet-location').text(pets[i].location);
      petTemplate.find('.btn-adopt').attr('data-id', pets[i].id);

      petsRow.append(petTemplate.html());
    }

    App.bindEvents();
    App.initProvider();
    return App.initContract();
  },

  initProvider: function() {
    if (window.ethereum) {
      // MetaMask (or another EIP-1193 wallet)
      // ethers: BrowserProvider wraps window.ethereum (web3: new Web3(window.ethereum))
      App.provider = new ethers.BrowserProvider(window.ethereum);

      // Reload state when the user switches account or network in MetaMask
      window.ethereum.on('accountsChanged', function() { App.markAdopted(); });
      window.ethereum.on('chainChanged', function() { window.location.reload(); });
    } else {
      // No wallet: talk to the Hardhat node directly (uses its unlocked test accounts)
      // ethers: JsonRpcProvider (web3: new Web3(HARDHAT_RPC_URL))
      App.provider = new ethers.JsonRpcProvider(HARDHAT_RPC_URL);
    }
  },

  initContract: async function() {
    // Written by `npx hardhat run scripts/deploy.js --network localhost`
    let deployment;
    try {
      deployment = await $.getJSON('Adoption.json');
    } catch (err) {
      console.error('src/Adoption.json not found. Run the deploy script first.');
      return;
    }

    // ethers: address first, then the ABI, then who talks to the contract. With a provider
    // the contract is read-only; handleAdopt connects it to a signer to send transactions.
    // (web3: new web3.eth.Contract(abi, address))
    App.contract = new ethers.Contract(deployment.address, deployment.abi, App.provider);
    return App.markAdopted();
  },

  bindEvents: function() {
    $(document).on('click', '.btn-adopt', App.handleAdopt);
    $(document).on('click', '#connectButton', App.connectWallet);
  },

  // Make sure MetaMask is on the Hardhat network (chain id 31337); add it if missing.
  // Unchanged: it talks to MetaMask directly (window.ethereum.request), not through a library.
  ensureHardhatNetwork: async function() {
    const chainIdHex = '0x' + HARDHAT_CHAIN_ID.toString(16);
    const current = await window.ethereum.request({ method: 'eth_chainId' });
    if (parseInt(current, 16) === HARDHAT_CHAIN_ID) return;

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: chainIdHex }]
      });
    } catch (err) {
      if (err.code === 4001) { // user rejected the switch
        err.message = '(during network switch) ' + err.message;
        throw err;
      }
      // Any other error (usually 4902 = chain not added yet; some MetaMask versions
      // nest it or report -32603) -> ask MetaMask to add the Hardhat network.
      console.log('Switch failed (' + err.code + '), adding Hardhat network:', err.message);
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [{
          chainId: chainIdHex,
          chainName: 'Hardhat Localhost',
          rpcUrls: [HARDHAT_RPC_URL],
          nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }
        }]
      });
    }
  },

  // Explicit user-initiated connection to MetaMask. Unchanged (window.ethereum.request).
  connectWallet: async function() {
    if (!window.ethereum) {
      alert('MetaMask is not available in this browser.');
      return;
    }

    let step = 'connect account (eth_requestAccounts)';
    try {
      // Connect first: MetaMask may refuse network switches from an unconnected site
      const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
      console.log('Connected account:', accounts[0]);
      step = 'switch/add Hardhat network';
      await App.ensureHardhatNetwork();
      console.log('On Hardhat network (chain ' + HARDHAT_CHAIN_ID + ')');

      if (accounts && accounts[0]) {
        $('#connectButton').text(
          'Connected: ' + accounts[0].slice(0, 6) + '...' + accounts[0].slice(-4)
        );
      }
    } catch (error) {
      console.error('Error connecting wallet at step "' + step + '":', JSON.stringify(error));
      if (error.code === -32002) {
        alert('MetaMask already has a request from this site waiting for you.\n\n' +
              'Click the MetaMask icon in the browser toolbar and approve it, ' +
              'then reload this page.');
        return;
      }
      alert('Could not connect to MetaMask.\n\nStep: ' + step +
            '\nCode: ' + error.code +
            '\nMessage: ' + (error.message || error) +
            '\n\nSee the browser console (F12) for details.');
    }
  },

  markAdopted: async function() {
    if (!App.contract) return;

    try {
      // ethers: call the function directly (web3: contract.methods.getAdopters().call())
      const adopters = await App.contract.getAdopters();

      for (let i = 0; i < adopters.length; i++) {
        // ethers: ethers.ZeroAddress instead of our own ZERO_ADDRESS constant
        if (adopters[i] !== ethers.ZeroAddress) {
          $('.panel-pet').eq(i).find('button').text('Success').attr('disabled', true);
        }
      }
    } catch (err) {
      console.error(err.shortMessage || err.message);
    }
  },

  handleAdopt: async function(event) {
    event.preventDefault();

    const petId = parseInt($(event.target).data('id'));

    try {
      if (window.ethereum) await App.ensureHardhatNetwork();

      // ethers: listAccounts() gives signers (accounts that can sign) without opening
      // MetaMask (web3: web3.eth.getAccounts() gave address strings)
      const accounts = await App.provider.listAccounts();
      if (!accounts || accounts.length === 0) {
        console.log('No accounts available. Click "Connect Wallet" first.');
        return;
      }

      // ethers: connect the contract to the signer, then call adopt like a function.
      // It resolves as soon as the transaction is SENT, so wait() for it to be mined
      // before re-rendering. (web3: contract.methods.adopt(petId).send({ from: accounts[0] })
      // resolved only when the transaction was mined.)
      const tx = await App.contract.connect(accounts[0]).adopt(petId);
      console.log('Transaction sent:', tx.hash);
      await tx.wait();
      await App.markAdopted();
    } catch (err) {
      // ethers: errors have a short message, a code ('ACTION_REJECTED' when the user clicks
      // Reject in MetaMask, instead of 4001) and, for a revert, the reason
      if (err.code === 'ACTION_REJECTED') {
        console.log('Transaction rejected in MetaMask.');
      } else {
        console.error(err.reason || err.shortMessage || err.message);
      }
    }
  }
};

$(function() {
  $(window).load(function() {
    App.init();
  });
});
