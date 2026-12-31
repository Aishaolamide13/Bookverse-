export default function BookLoading() {
  return (
    <main className="page" style={{ padding: "44px 0 80px" }} aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading book</span>
      <div className="grid grid-2" style={{ gap: 44, alignItems: "start" }}>
        <div className="skeleton" style={{ aspectRatio: "2 / 3", width: "min(360px, 100%)", borderRadius: 4 }} />
        <div>
          <div className="skeleton" style={{ height: 11, width: 80 }} />
          <div className="skeleton" style={{ height: 46, width: "90%", marginTop: 16 }} />
          <div className="skeleton" style={{ height: 14, width: "58%", marginTop: 14 }} />
          <div className="skeleton" style={{ height: 92, marginTop: 22, borderRadius: 4 }} />
          <div className="skeleton" style={{ height: 48, width: 210, marginTop: 22, borderRadius: 4 }} />
        </div>
      </div>
    </main>
  );
}
