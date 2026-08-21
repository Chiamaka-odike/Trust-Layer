import { useState } from "react";
import logo from "./assets/logo.png";

const XLAYER_TESTNET_RPC = "https://testrpc.xlayer.tech/terigon";
const BACKEND_URL = "http://localhost:3001";

function Dashboard() {
  const [address, setAddress] = useState(null);
  const [balance, setBalance] = useState(null);
  const [txCount, setTxCount] = useState(null);
  const [summary, setSummary] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [lookupAddress, setLookupAddress] = useState("");
  const [lookupResult, setLookupResult] = useState(null);
  const [isLookingUp, setIsLookingUp] = useState(false);

  const [txHash, setTxHash] = useState("");
  const [txStatus, setTxStatus] = useState(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);

  async function connectWallet() {
    if (!window.okxwallet) {
      alert(
        "OKX Wallet not found. Please install the OKX Wallet browser extension.",
      );
      return;
    }

    const accounts = await window.okxwallet.request({
      method: "eth_requestAccounts",
    });
    setAddress(accounts[0]);
  }

  async function fetchBalance() {
    const response = await fetch(XLAYER_TESTNET_RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "eth_getBalance",
        params: [address, "latest"],
        id: 1,
      }),
    });

    const data = await response.json();
    const balanceInWei = parseInt(data.result, 16);
    const balanceInOKB = balanceInWei / 1e18;
    setBalance(balanceInOKB);
  }

  async function fetchTxCount() {
    const response = await fetch(XLAYER_TESTNET_RPC, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "eth_getTransactionCount",
        params: [address, "latest"],
        id: 1,
      }),
    });

    const data = await response.json();
    const count = parseInt(data.result, 16);
    setTxCount(count);
  }

  async function analyzeWallet() {
    setIsAnalyzing(true);
    setSummary(null);

    try {
      const response = await fetch(`${BACKEND_URL}/summarize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, balance, txCount }),
      });

      const data = await response.json();

      if (!response.ok) {
        setSummary(`Error: ${data.error}`);
      } else {
        setSummary(data.summary);
      }
    } catch (err) {
      setSummary("Could not reach the backend server. Is it running?");
    } finally {
      setIsAnalyzing(false);
    }
  }

  async function lookupWallet() {
    if (!lookupAddress) {
      alert("Please enter a wallet address to look up.");
      return;
    }

    setIsLookingUp(true);
    setLookupResult(null);

    try {
      const balanceResponse = await fetch(XLAYER_TESTNET_RPC, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "eth_getBalance",
          params: [lookupAddress, "latest"],
          id: 1,
        }),
      });
      const balanceData = await balanceResponse.json();
      const balanceInOKB = parseInt(balanceData.result, 16) / 1e18;

      const txCountResponse = await fetch(XLAYER_TESTNET_RPC, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "eth_getTransactionCount",
          params: [lookupAddress, "latest"],
          id: 1,
        }),
      });
      const txCountData = await txCountResponse.json();
      const lookupTxCount = parseInt(txCountData.result, 16);

      const codeResponse = await fetch(XLAYER_TESTNET_RPC, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "eth_getCode",
          params: [lookupAddress, "latest"],
          id: 1,
        }),
      });
      const codeData = await codeResponse.json();
      const isContract = codeData.result !== "0x";

      setLookupResult({
        balance: balanceInOKB,
        txCount: lookupTxCount,
        isContract,
      });
    } catch (err) {
      alert("Could not look up that address. Make sure it is a valid address.");
    } finally {
      setIsLookingUp(false);
    }
  }

  async function checkTxStatus() {
    if (!txHash) {
      alert("Please enter a transaction hash to check.");
      return;
    }

    setIsCheckingStatus(true);
    setTxStatus(null);

    try {
      const response = await fetch(XLAYER_TESTNET_RPC, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          method: "eth_getTransactionReceipt",
          params: [txHash],
          id: 1,
        }),
      });

      const data = await response.json();

      if (!data.result) {
        setTxStatus({ found: false });
      } else {
        setTxStatus({ found: true, success: data.result.status === "0x1" });
      }
    } catch (err) {
      alert("Could not check that transaction. Make sure the hash is valid.");
    } finally {
      setIsCheckingStatus(false);
    }
  }

  function shortenAddress(addr) {
    if (!addr) return "";
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-xl mx-auto space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2.5">
            <img
              src={logo}
              alt="Trust Layer logo"
              className="w-9 h-9 rounded-lg"
            />
            <h1 className="text-2xl font-extrabold text-black tracking-tight">
              Trust Layer
            </h1>
          </div>
          {!address && (
            <button
              onClick={connectWallet}
              className="bg-black hover:bg-gray-800 text-white text-sm font-bold px-5 py-2.5 rounded-xl transition-colors shadow-lg shadow-white/5"
            >
              Connect Wallet
            </button>
          )}
        </div>

        {address && (
          <>
            {/* Hero balance card */}
            <div className="bg-white border border-gray-200 rounded-3xl p-7 shadow-lg shadow-gray-200/60">
              <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                Connected wallet
              </p>
              <p className="font-mono text-sm text-gray-400 mb-5">
                {shortenAddress(address)}
              </p>

              {balance !== null ? (
                <>
                  <p className="text-5xl font-extrabold text-black tracking-tight">
                    {balance}{" "}
                    <span className="text-2xl text-gray-500 font-bold">
                      OKB
                    </span>
                  </p>
                  <a
                    href={`https://www.oklink.com/x-layer-testnet/address/${address}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block mt-3 text-sm font-bold text-gray-500 hover:text-black transition-colors"
                  >
                    View full transaction history →
                  </a>
                </>
              ) : (
                <button
                  onClick={fetchBalance}
                  className="bg-black hover:bg-gray-800 text-white text-sm font-bold px-4 py-2 rounded-lg transition-colors"
                >
                  Check balance
                </button>
              )}
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-md shadow-gray-200/60">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                  Transactions sent
                </p>
                {txCount !== null ? (
                  <p className="text-3xl font-extrabold text-black">
                    {txCount}
                  </p>
                ) : (
                  <button
                    onClick={fetchTxCount}
                    className="bg-black hover:bg-gray-800 text-white text-sm font-bold px-4 py-2 rounded-lg transition-colors"
                  >
                    Check
                  </button>
                )}
              </div>

              <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-md shadow-gray-200/60 flex items-center">
                <button
                  onClick={analyzeWallet}
                  disabled={isAnalyzing || balance === null || txCount === null}
                  className="w-full bg-black hover:bg-gray-800 disabled:bg-gray-200 disabled:text-gray-400 text-white text-sm font-bold py-3 rounded-xl transition-colors"
                >
                  {isAnalyzing ? "Analyzing…" : "Analyze wallet"}
                </button>
              </div>
            </div>

            {/* AI summary card */}
            {summary && (
              <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-lg shadow-gray-200/60">
                <div className="inline-flex items-center gap-1.5 bg-black/5 rounded-full px-3 py-1 mb-3">
                  <span className="w-1.5 h-1.5 rounded-full bg-black"></span>
                  <p className="text-xs font-bold uppercase tracking-wider text-black">
                    AI insight
                  </p>
                </div>
                <p className="text-gray-700 text-sm leading-relaxed">
                  {summary}
                </p>
              </div>
            )}
          </>
        )}

        {/* Wallet Lookup card */}
        <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-lg shadow-gray-200/60 space-y-4">
          <div>
            <h2 className="text-lg font-extrabold text-black">Wallet lookup</h2>
            <p className="text-sm text-gray-500 mt-1">
              Check any address before you trust it.
            </p>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="0x..."
              value={lookupAddress}
              onChange={(e) => setLookupAddress(e.target.value)}
              className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm text-black placeholder-gray-400 font-mono focus:outline-none focus:border-black transition-colors"
            />
            <button
              onClick={lookupWallet}
              disabled={isLookingUp}
              className="bg-black hover:bg-gray-800 disabled:bg-gray-200 disabled:text-gray-400 text-white text-sm font-bold px-5 py-3 rounded-xl transition-colors whitespace-nowrap"
            >
              {isLookingUp ? "Looking up…" : "Look up"}
            </button>
          </div>

          {lookupResult && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
                    Balance
                  </p>
                  <p className="text-base font-extrabold text-black">
                    {lookupResult.balance} OKB
                  </p>
                </div>
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
                    Tx sent
                  </p>
                  <p className="text-base font-extrabold text-black">
                    {lookupResult.txCount}
                  </p>
                </div>
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
                    Type
                  </p>
                  <span
                    className={`inline-block text-xs font-bold px-2.5 py-1 rounded-full mt-0.5 ${
                      lookupResult.isContract
                        ? "bg-amber-400/15 text-amber-400"
                        : "bg-green-400/15 text-green-400"
                    }`}
                  >
                    {lookupResult.isContract ? "Contract" : "Wallet"}
                  </span>
                </div>
              </div>

              <a
                href={`https://www.oklink.com/x-layer-testnet/address/${lookupAddress}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center bg-gray-50 hover:bg-gray-100 border border-gray-200 text-sm font-bold text-black py-2.5 rounded-xl transition-colors"
              >
                View full transaction history →
              </a>
            </div>
          )}
        </div>

        {/* Transaction Status card */}
        <div className="bg-white border border-gray-200 rounded-3xl p-6 shadow-lg shadow-gray-200/60 space-y-4">
          <div>
            <h2 className="text-lg font-extrabold text-black">
              Transaction status
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Check whether a transaction succeeded or failed.
            </p>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Transaction hash (0x...)"
              value={txHash}
              onChange={(e) => setTxHash(e.target.value)}
              className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm text-black placeholder-gray-400 font-mono focus:outline-none focus:border-black transition-colors"
            />
            <button
              onClick={checkTxStatus}
              disabled={isCheckingStatus}
              className="bg-black hover:bg-gray-800 disabled:bg-gray-200 disabled:text-gray-400 text-white text-sm font-bold px-5 py-3 rounded-xl transition-colors whitespace-nowrap"
            >
              {isCheckingStatus ? "Checking…" : "Check status"}
            </button>
          </div>

          {txStatus && (
            <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
              {!txStatus.found ? (
                <p className="text-sm text-gray-400">
                  Transaction not found — it may still be pending, or the hash
                  may be incorrect.
                </p>
              ) : txStatus.success ? (
                <span className="inline-block text-xs font-bold px-2.5 py-1 rounded-full bg-green-400/15 text-green-400">
                  Success
                </span>
              ) : (
                <span className="inline-block text-xs font-bold px-2.5 py-1 rounded-full bg-red-400/15 text-red-400">
                  Failed
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
