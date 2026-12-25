import { useEffect, useState } from "react";
import { fetchHealth } from "./services/api.js";

function App() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchHealth()
      .then((data) => setHealth(data))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-slate-950 text-slate-100">
      <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold tracking-tight">NeuralDesk</h1>
          <span className="rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-300 border border-indigo-500/30">
            Foundation Ready
          </span>
        </div>
        <p className="text-sm text-slate-400 mb-6">
          Your Knowledge. Connected. Understood.
        </p>

        <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Backend Health Status
          </h2>
          {error ? (
            <p className="text-sm text-amber-400">
              Backend not reachable ({error}). Start the Express server on port 5000.
            </p>
          ) : health ? (
            <pre className="text-xs text-emerald-300 overflow-x-auto">
              {JSON.stringify(health, null, 2)}
            </pre>
          ) : (
            <p className="text-sm text-slate-400">Checking backend connection...</p>
          )}
        </div>
      </div>
    </main>
  );
}

export default App;
