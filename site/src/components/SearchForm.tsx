interface SearchFormProps {
  defaultValue: string;
}

export function SearchForm({ defaultValue }: SearchFormProps) {
  return (
    <form action="/" method="GET" className="flex justify-center">
      <div className="flex">
        <input
          type="text"
          name="name"
          defaultValue={defaultValue}
          placeholder="Enter a name"
          className="px-4 py-2 text-lg border border-gray-300 rounded-l-md focus:outline-none focus:ring-2 focus:ring-slate-500 focus:border-transparent"
        />
        <button
          type="submit"
          className="px-6 py-2 text-lg bg-slate-700 text-white rounded-r-md hover:bg-slate-800 transition-colors"
        >
          Search Name
        </button>
      </div>
    </form>
  );
}
