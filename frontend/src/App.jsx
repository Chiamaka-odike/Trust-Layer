import { useState } from 'react'

const XLAYER_TESTNET_RPC = 'https://testrpc.xlayer.tech/terigon'
const BACKEND_URL = 'http://localhost:3001'

function App() {
  const [address, setAddress] = useState(null)
  const [balance, setBalance] = useState(null)
  const [txCount, setTxCount] = useState(null)
  const [summary, setSummary] = useState(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)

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
    </div>
  )
}

export default App