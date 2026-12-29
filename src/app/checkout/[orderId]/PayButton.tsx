"use client";

import { useState } from "react";

export function PayButton({ orderId }: { orderId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pay() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/orders/${orderId}/pay`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start the payment.");
      if (data.redirect) {
        window.location.href = data.redirect;
        return;
      }
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      throw new Error("Paystack did not return a checkout page. Please try again.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the payment.");
      setBusy(false);
    }
  }

  return (
    <div className="stack" style={{ gap: 8 }}>
      <button className="btn btn-lg btn-block" onClick={pay} disabled={busy}>
        {busy ? "Opening secure checkout…" : "Continue to secure payment"}
      </button>
      {error && <span className="error-text">{error}</span>}
    </div>
  );
}
