export default function Loading() {
  return (
    <div className="loading-state" role="status">
      <div className="skeleton h-10 w-72 mb-4" />
      <div className="skeleton h-5 w-96 mb-8" />
      <div className="stat-grid">
        {[1, 2, 3, 4].map((x) => (
          <div key={x} className="skeleton h-40" />
        ))}
      </div>
      <div className="skeleton h-80 mt-6" />
      <span className="sr-only">Loading your workspace…</span>
    </div>
  );
}
