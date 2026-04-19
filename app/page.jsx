export default function Home() {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "system-ui, sans-serif",
        background: "#F1F5F9",
        color: "#64748B",
        fontSize: 14,
      }}
    >
      Open a disposition link from your email (includes{" "}
      <code style={{ background: "#E2E8F0", padding: "2px 6px", borderRadius: 4 }}>
        /disposition?...
      </code>
      ).
    </div>
  );
}
