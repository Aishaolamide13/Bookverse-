export default function DiscoverLoading() {
  return (
    <main className="page" style={{ padding: "44px 0 80px" }} aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading books</span>
      <div className="skeleton" style={{ height: 11, width: 90 }} />
      <div className="skeleton" style={{ height: 40, width: "min(460px, 80%)", marginTop: 16 }} />
      <div className="skeleton" style={{ height: 14, width: "min(520px, 92%)", marginTop: 14 }} />
      <div className="skeleton" style={{ height: 132, marginTop: 30, borderRadius: 4 }} />
      <div className="grid grid-4" style={{ gap: 30, marginTop: 30 }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i}>
            <div className="skeleton" style={{ aspectRatio: "2 / 3" }} />
            <div className="skeleton" style={{ height: 13, width: "78%", marginTop: 14 }} />
            <div className="skeleton" style={{ height: 10, width: "52%", marginTop: 9 }} />
          </div>
        ))}
      </div>
    </main>
  );
}
