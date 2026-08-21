import { useNavigate } from "react-router-dom";
import logo from "./assets/logo.png";

function Landing() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-xl w-full text-center space-y-8">
        <div>
          <img
            src={logo}
            alt="Trust Layer logo"
            className="w-32 h-32 mx-auto rounded-2xl mb-4"
          />
          <h1 className="text-4xl font-extrabold text-black tracking-tight">
            Trust Layer
          </h1>
          <p className="text-gray-500 mt-3 text-lg">
            An AI-powered transparency tool for X Layer.
          </p>
        </div>

        <p className="text-gray-600 leading-relaxed max-w-md mx-auto">
          Get a plain-English AI summary of your wallet, look up any address
          before you trust it, and verify whether a transaction actually went
          through.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-md shadow-gray-200/60">
            <p className="text-sm font-extrabold text-black mb-1">
              AI wallet summary
            </p>
            <p className="text-xs text-gray-500">
              Plain-English insight into your balance and activity.
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-md shadow-gray-200/60">
            <p className="text-sm font-extrabold text-black mb-1">
              Wallet lookup
            </p>
            <p className="text-xs text-gray-500">
              Check any address before you trust it.
            </p>
          </div>
          <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-md shadow-gray-200/60">
            <p className="text-sm font-extrabold text-black mb-1">
              Transaction status
            </p>
            <p className="text-xs text-gray-500">
              Verify whether a transaction succeeded or failed.
            </p>
          </div>
        </div>

        <button
          onClick={() => navigate("/app")}
          className="bg-black hover:bg-gray-800 text-white text-sm font-bold px-6 py-3 rounded-xl transition-colors shadow-lg shadow-gray-300/60"
        >
          Launch app →
        </button>
      </div>
    </div>
  );
}

export default Landing;
