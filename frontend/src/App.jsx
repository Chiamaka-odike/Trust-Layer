import { useState } from 'react'

const XLAYER_TESTNET_RPC = 'https://testrpc.xlayer.tech/terigon'
const BACKEND_URL = 'http://localhost:3001'

function App() {
  const [address, setAddress] = useState(null)
  const [balance, setBalance] = useState(null)
  const [txCount, setTxCount] = useState(null)
  const [summary, setSummary] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const [lookupAddress, setLookupAddress] = useState('')
  const [lookupResult, setLookupResult] = useState(null)
  const [isLookingUp, setIsLookingUp] = useState(false)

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

  async function analyzeWallet() {
    setIsAnalyzing(true)
    setSummary(null)

    try {
      const response = await fetch(`${BACKEND_URL}/summarize`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address, balance, txCount })
      })

      const data = await response.json()

      if (!response.ok) {
        setSummary(`Error: ${data.error}`)
      } else {
        setSummary(data.summary)
      }
    } catch (err) {
      setSummary('Could not reach the backend server. Is it running?')
    } finally {
      setIsAnalyzing(false)
    }
  }

  async function lookupWallet() {
    if (!lookupAddress) {
      alert('Please enter a wallet address to look up.')
      return
    }

    setIsLookingUp(true)
    setLookupResult(null)

    try {
      const balanceResponse = await fetch(XLAYER_TESTNET_RPC, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'eth_getBalance',
          params: [lookupAddress, 'latest'],
          id: 1
        })
      })
      const balanceData = await balanceResponse.json()
      const balanceInOKB = parseInt(balanceData.result, 16) / 1e18

      const txCountResponse = await fetch(XLAYER_TESTNET_RPC, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'eth_getTransactionCount',
          params: [lookupAddress, 'latest'],
          id: 1
        })
      })
      const txCountData = await txCountResponse.json()
      const lookupTxCount = parseInt(txCountData.result, 16)

      // eth_getCode returns '0x' (empty) for a regular wallet, or the
      // contract's bytecode (a long hex string) if it's a smart contract.
      const codeResponse = await fetch(XLAYER_TESTNET_RPC, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'eth_getCode',
          params: [lookupAddress, 'latest'],
          id: 1
        })
      })
      const codeData = await codeResponse.json()
      const isContract = codeData.result !== '0x'

      setLookupResult({ balance: balanceInOKB, txCount: lookupTxCount, isContract })
    } catch (err) {
      alert('Could not look up that address. Make sure it is a valid address.')
    } finally {
      setIsLookingUp(false)
    }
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

      {balance !== null && txCount !== null && (
        <button onClick={analyzeWallet} disabled={isAnalyzing}>
          {isAnalyzing ? 'Analyzing...' : 'Analyze My Wallet'}
        </button>
      )}

      {summary && <p>{summary}</p>}

      <hr />

      <h2>Wallet Lookup</h2>
      <p>Check any address before you trust it — balance, transaction count, and whether it's a regular wallet or a smart contract.</p>

      <input
        type="text"
        placeholder="Paste any wallet address (0x...)"
        value={lookupAddress}
        onChange={(e) => setLookupAddress(e.target.value)}
      />

      <button onClick={lookupWallet} disabled={isLookingUp}>
        {isLookingUp ? 'Looking up...' : 'Look Up Address'}
      </button>

      {lookupResult && (
        <div>
          <p>Balance: {lookupResult.balance} OKB</p>
          <p>Total transactions sent: {lookupResult.txCount}</p>
          <p>Type: {lookupResult.isContract ? 'Smart Contract' : 'Regular Wallet'}</p>
        </div>
      )}
    </div>
  )
}

export default App