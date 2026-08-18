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
    <div className="min-h-screen bg-white py-10 px-4">
      <div className="max-w-xl mx-auto space-y-6">
        <div className="text-center border-b border-black pb-6">
          <h1 className="text-4xl font-bold text-black tracking-tight">Trust Layer</h1>
          <p className="text-black/70 mt-1">Connect your wallet to get started.</p>
        </div>

        <div className="border border-black rounded-lg p-6 space-y-3">
          <button
            onClick={connectWallet}
            className="w-full bg-black hover:bg-white hover:text-black text-white font-medium px-4 py-2 rounded-md border border-black transition-colors"
          >
            Connect Wallet
          </button>

          {address && <p className="text-sm text-black/60 break-all">Connected: {address}</p>}

          {address && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={fetchBalance}
                className="flex-1 bg-white hover:bg-black hover:text-white text-black border border-black px-4 py-2 rounded-md text-sm transition-colors"
              >
                Check Balance
              </button>
              <button
                onClick={fetchTxCount}
                className="flex-1 bg-white hover:bg-black hover:text-white text-black border border-black px-4 py-2 rounded-md text-sm transition-colors"
              >
                Check Transaction Count
              </button>
            </div>
          )}

          {balance !== null && (
            <p className="text-black">Balance: <span className="font-semibold">{balance} OKB</span></p>
          )}

          {txCount !== null && (
            <p className="text-black">Total transactions sent: <span className="font-semibold">{txCount}</span></p>
          )}

          {balance !== null && txCount !== null && (
            <button
              onClick={analyzeWallet}
              disabled={isAnalyzing}
              className="w-full bg-black hover:bg-white hover:text-black text-white disabled:opacity-40 px-4 py-2 rounded-md border border-black transition-colors"
            >
              {isAnalyzing ? 'Analyzing...' : 'Analyze My Wallet'}
            </button>
          )}

          {summary && (
            <p className="bg-white border border-black text-black rounded-md p-3 text-sm leading-relaxed">
              {summary}
            </p>
          )}
        </div>

        <div className="border border-black rounded-lg p-6 space-y-3">
          <h2 className="text-xl font-semibold text-black">Wallet Lookup</h2>
          <p className="text-sm text-black/70">
            Check any address before you trust it — balance, transaction count, and whether it's a regular wallet or a smart contract.
          </p>

          <input
            type="text"
            placeholder="Paste any wallet address (0x...)"
            value={lookupAddress}
            onChange={(e) => setLookupAddress(e.target.value)}
            className="w-full border border-black rounded-md px-3 py-2 text-sm text-black placeholder-black/40 focus:outline-none focus:ring-2 focus:ring-black"
          />

          <button
            onClick={lookupWallet}
            disabled={isLookingUp}
            className="w-full bg-black hover:bg-white hover:text-black text-white disabled:opacity-40 px-4 py-2 rounded-md text-sm border border-black transition-colors"
          >
            {isLookingUp ? 'Looking up...' : 'Look Up Address'}
          </button>

          {lookupResult && (
            <div className="text-sm text-black space-y-1 border border-black rounded-md p-3">
              <p>Balance: <span className="font-semibold">{lookupResult.balance} OKB</span></p>
              <p>Total transactions sent: <span className="font-semibold">{lookupResult.txCount}</span></p>
              <p>
                Type:{' '}
                <span className="font-semibold border border-black rounded px-2 py-0.5">
                  {lookupResult.isContract ? 'Smart Contract' : 'Regular Wallet'}
                </span>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default App
