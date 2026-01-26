export function Header() {
  return (
    <header className="bg-slate-700 text-white py-4 px-6">
      <a href="/" className="block">
        <h1 className="text-3xl font-bold">Name Popularity</h1>
        <p className="text-slate-300 text-base">
          Search for the popularity of a name over time
        </p>
      </a>
    </header>
  );
}
