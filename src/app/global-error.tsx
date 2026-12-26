"use client";

import React from "react";

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#FAF8F4",
          color: "#141517",
          fontFamily: "system-ui, -apple-system, sans-serif",
          padding: "24px",
          textAlign: "center",
        }}
      >
        <h1 style={{ fontSize: "22px", marginBottom: "8px" }}>QuietDesk hit an unexpected error</h1>
        <p style={{ maxWidth: "460px", color: "#575B63", fontSize: "14px", lineHeight: 1.5 }}>
          {error?.message || "Please reload the page to load the latest version."}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            marginTop: "20px",
            backgroundColor: "#141517",
            color: "#FFFFFF",
            border: "none",
            borderRadius: "999px",
            padding: "10px 22px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          Reload QuietDesk
        </button>
      </body>
    </html>
  );
}
