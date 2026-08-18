import { useState } from 'react'

const XLAYER_TESTNET_RPC = 'https://testrpc.xlayer.tech/terigon'

function App() {
  const [address, setAddress] = useState(null)
  const [balance, setBalance] = useState(null)
  const [txCount, setTxCount] = useState(null)

  async function connectWallet() {
    if (!window.okxwallet) {
      alert('OKX Wallet not found. Please install the OKX Wallet browser extension.')
      return
    }

    const accounts = await window.okxwallet.request({ method: 'eth_requestAccounts' })
    setAddress(accounts[0])
  }

  async function fetchBalance() {
    const response = await fetch(XLAYER_TESTNET_RPC, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_getBalance',
        params: [address, 'latest'],
        id: 1
      })
    })

    const data = await response.json()
    const balanceInWei = parseInt(data.result, 16)
    const balanceInOKB = balanceInWei / 1e18
    setBalance(balanceInOKB)
  }

  async function fetchTxCount() {
    const response = await fetch(XLAYER_TESTNET_RPC, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        method: 'eth_getTransactionCount',
        params: [address, 'latest'],
        id: 1
      })
    })

    const data = await response.json()
    const count = parseInt(data.result, 16)
    setTxCount(count)
  }

  return (
    <div>
      <h1>AI Wallet Copilot</h1>
      <p>Connect your wallet to get started.</p>

      <button onClick={connectWallet}>Connect Wallet</button>

      {address && <p>Connected: {address}</p>}

      {address && <button onClick={fetchBalance}>Check Balance</button>}

      {balance !== null && <p>Balance: {balance} OKB</p>}

      {address && <button onClick={fetchTxCount}>Check Transaction Count</button>}

      {txCount !== null && <p>Total transactions sent: {txCount}</p>}
    </div>
  )
}

export default App