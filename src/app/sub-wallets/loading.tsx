export default function SubWalletsLoading() {
  return (
    <div className="mx-auto max-w-7xl animate-pulse space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="h-24 rounded-2xl border border-slate-200 bg-white" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="h-28 rounded-2xl border border-slate-200 bg-white" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {[1, 2].map((idx) => (
          <div key={idx} className="h-52 rounded-2xl border border-slate-200 bg-white" />
        ))}
      </div>
    </div>
  );
}
