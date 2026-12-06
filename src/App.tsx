export function App() {
  return (
    <main className="min-h-screen bg-stone-950 text-stone-100 flex items-center justify-center p-6">
      <div className="max-w-lg w-full border border-stone-800 bg-stone-900/60 p-8 space-y-6">
        <header className="space-y-2 border-b border-stone-800 pb-5">
          <p className="text-xs uppercase tracking-[0.2em] text-amber-400 font-medium">
            Project Initialization
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-stone-50">
            Ember Hypsometer
          </h1>
        </header>

        <section className="space-y-4 text-sm leading-relaxed text-stone-300">
          <p>
            Ember Hypsometer is initialized and ready for development across 20 structured phases.
          </p>
          <p className="text-stone-400">
            The imported repository contained only <code className="text-stone-200">README.md</code>, so a minimal Vite + React runtime shell has been configured on port 3000.
          </p>
        </section>
      </div>
    </main>
  );
}

export default App;
