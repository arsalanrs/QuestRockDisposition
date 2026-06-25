"use client";

import { useEffect, useState } from "react";

/** Submit status + note → inbound API (Shape + Call Tracker + admin email). */
const API_SUBMIT = "/api/disposition/submit";

function submitStorageKey(leadId, status, lo) {
  return `shapeDispositionSubmit:v1:${leadId}:${status}:${lo}`;
}

function statusStorageKey(leadId, status, lo) {
  return `shapeDispositionStatus:v1:${leadId}:${status}:${lo}`;
}

const STATUS_MAP = {
  advanced: {
    label: "Advanced",
    short: "Advanced",
    color: "#16A34A",
    light: "#F0FDF4",
    border: "#BBF7D0",
    text: "#15803D",
    icon: "✓",
    category: "Green",
    categoryColor: "#16A34A",
  },
  did_not_advance: {
    label: "Did Not Advance",
    short: "Did Not Advance",
    color: "#EAB308",
    light: "#FEFCE8",
    border: "#FEF08A",
    text: "#A16207",
    icon: "⏸",
    category: "Yellow",
    categoryColor: "#EAB308",
  },
  not_contacted: {
    label: "Not Contacted",
    short: "Not Contacted",
    color: "#F59E0B",
    light: "#FFF7ED",
    border: "#FED7AA",
    text: "#C2410C",
    icon: "📵",
    category: "Yellow",
    categoryColor: "#F59E0B",
  },
  turndown: {
    label: "Turndown",
    short: "Turndown",
    color: "#DC2626",
    light: "#FEF2F2",
    border: "#FECACA",
    text: "#B91C1C",
    icon: "🚫",
    category: "Red",
    categoryColor: "#DC2626",
  },
  bad_lead: {
    label: "Bad Lead",
    short: "Bad Lead",
    color: "#B91C1C",
    light: "#FEF2F2",
    border: "#FCA5A5",
    text: "#991B1B",
    icon: "✕",
    category: "Red",
    categoryColor: "#B91C1C",
  },
  help_requested: {
    label: "Help Requested",
    short: "Help Requested",
    color: "#7C3AED",
    light: "#FAF5FF",
    border: "#DDD6FE",
    text: "#6D28D9",
    icon: "🚨",
    category: "Purple",
    categoryColor: "#7C3AED",
    isHelp: true,
  },
};

const LO_LOOKUP = {
  jsherard: "Jessica Sherard",
  nsmith: "Nikk Smith",
  tjohnson: "Tyler Johnson",
  bjohnston: "Bastian Johnston",
  scurry: "Stephen Curry",
  tchisholm: "Tashawna Chisholm",
};

function Spinner({ color }) {
  return (
    <span
      style={{
        display: "inline-block",
        width: 14,
        height: 14,
        border: `2px solid ${color}40`,
        borderTop: `2px solid ${color}`,
        borderRadius: "50%",
        animation: "spin 0.7s linear infinite",
        verticalAlign: "middle",
        marginRight: 6,
      }}
    />
  );
}

export default function DispositionPage() {
  const [params, setParams] = useState(null);
  const [note, setNote] = useState("");
  const [noteSubmitted, setNoteSubmitted] = useState(false);
  const [noteError, setNoteError] = useState(false);
  const [noteErrorMessage, setNoteErrorMessage] = useState("");
  const [noteLoading, setNoteLoading] = useState(false);
  const [statusSyncing, setStatusSyncing] = useState(false);
  const [statusSynced, setStatusSynced] = useState(false);
  const [statusSyncError, setStatusSyncError] = useState("");

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const lo = p.get("lo") || "unknown";
    const next = {
      leadId: p.get("leadId") || "N/A",
      status: p.get("status") || "unknown",
      lo,
      leadName: p.get("leadName") || "Unknown Caller",
      leadPhone: p.get("leadPhone") || "N/A",
      loName: p.get("loName") || LO_LOOKUP[lo] || p.get("lo") || "Unknown LO",
    };
    setParams(next);
    const submitKey = submitStorageKey(next.leadId, next.status, next.lo);
    if (typeof window !== "undefined" && window.sessionStorage.getItem(submitKey) === "1") {
      setNoteSubmitted(true);
    }
  }, []);

  useEffect(() => {
    if (!params) return;
    const statusKey = statusStorageKey(params.leadId, params.status, params.lo);
    if (typeof window !== "undefined" && window.sessionStorage.getItem(statusKey) === "1") {
      setStatusSynced(true);
      return;
    }

    let cancelled = false;
    (async () => {
      setStatusSyncing(true);
      setStatusSyncError("");
      try {
        const r = await fetch(API_SUBMIT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            leadId: params.leadId,
            status: params.status,
            lo: params.lo,
            loName: params.loName,
            leadName: params.leadName,
            leadPhone: params.leadPhone,
            note: "",
            timestamp: new Date().toISOString(),
            ...(params.status === "help_requested" && { helpRequest: true }),
          }),
        });
        if (cancelled) return;
        if (r.ok) {
          try {
            window.sessionStorage.setItem(statusKey, "1");
          } catch {
            /* ignore */
          }
          setStatusSynced(true);
        } else {
          const data = await r.json().catch(() => ({}));
          setStatusSyncError(
            [data.error, data.detail?.shape_sync?.error].filter(Boolean).join(" — ") ||
              `Shape sync failed (${r.status})`,
          );
        }
      } catch {
        if (!cancelled) setStatusSyncError("Network error syncing status to Shape.");
      } finally {
        if (!cancelled) setStatusSyncing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [params]);

  const handleSubmit = async () => {
    if (noteSubmitted || noteLoading || !params) return;
    setNoteLoading(true);
    setNoteError(false);
    setNoteErrorMessage("");
    try {
      const r = await fetch(API_SUBMIT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: params.leadId,
          status: params.status,
          lo: params.lo,
          loName: params.loName,
          leadName: params.leadName,
          leadPhone: params.leadPhone,
          note: note.trim(),
          timestamp: new Date().toISOString(),
          ...(params.status === "help_requested" && { helpRequest: true }),
        }),
      });
      if (r.ok) {
        setNoteSubmitted(true);
        try {
          window.sessionStorage.setItem(
            submitStorageKey(params.leadId, params.status, params.lo),
            "1",
          );
        } catch {
          /* ignore */
        }
      } else {
        const data = await r.json().catch(() => ({}));
        setNoteError(true);
        setNoteErrorMessage(
          [data.error, data.detail].filter(Boolean).join(" — ") ||
            `Request failed (${r.status})`,
        );
      }
    } catch {
      setNoteError(true);
      setNoteErrorMessage("Network error — check connection or try again.");
    } finally {
      setNoteLoading(false);
    }
  };

  if (!params)
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#F8FAFC",
          fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
        }}
      >
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: 36,
              height: 36,
              border: "3px solid #E5E7EB",
              borderTop: "3px solid #111827",
              borderRadius: "50%",
              animation: "spin 0.7s linear infinite",
              margin: "0 auto 16px",
            }}
          />
          <p style={{ margin: 0, fontSize: 14, color: "#6B7280" }}>Loading...</p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );

  const cfg = STATUS_MAP[params.status] || {
    label: params.status,
    short: params.status,
    color: "#6B7280",
    light: "#F9FAFB",
    border: "#E5E7EB",
    text: "#374151",
    icon: "❓",
    category: "Unknown",
    categoryColor: "#6B7280",
  };

  const initials = params.leadName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#F1F5F9",
        fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
        padding: "32px 16px 64px",
      }}
    >
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        .note-textarea:focus { outline: none; border-color: ${cfg.color} !important; }
        .submit-btn:hover:not(:disabled) { opacity: 0.9; transform: translateY(-1px); }
        .submit-btn:active:not(:disabled) { transform: translateY(0); }
        .submit-btn { transition: all 0.15s ease; }
      `}</style>

      <div style={{ maxWidth: 560, margin: "0 auto", animation: "fadeUp 0.4s ease" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 24 }}>
          <div style={{ background: "#111827", borderRadius: 8, padding: "6px 14px" }}>
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "#fff",
                letterSpacing: "1.5px",
              }}
            >
              SHAPE CRM
            </span>
          </div>
          <span style={{ fontSize: 12, color: "#9CA3AF" }}>Disposition Portal</span>
        </div>

        <div
          style={{
            background: "#ffffff",
            borderRadius: 18,
            border: "1px solid #E5E7EB",
            overflow: "hidden",
          }}
        >
          <div style={{ background: "#111827", padding: "32px 36px 28px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
              }}
            >
              <div>
                <div
                  style={{
                    display: "inline-block",
                    background: cfg.color,
                    borderRadius: 20,
                    padding: "3px 12px",
                    marginBottom: 14,
                  }}
                >
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      color: "#fff",
                      letterSpacing: "1.5px",
                      textTransform: "uppercase",
                    }}
                  >
                    {cfg.category}
                  </span>
                </div>
                <h1
                  style={{
                    margin: "0 0 6px",
                    fontSize: 24,
                    fontWeight: 700,
                    color: "#fff",
                    letterSpacing: -0.5,
                    lineHeight: 1.2,
                  }}
                >
                  {cfg.icon} {cfg.short}
                </h1>
                <p style={{ margin: 0, fontSize: 13, color: "#9CA3AF" }}>{cfg.label}</p>
              </div>
              <div style={{ textAlign: "right", flexShrink: 0, paddingLeft: 16 }}>
                {noteSubmitted ? (
                  <div
                    style={{
                      background: "#16A34A",
                      borderRadius: 8,
                      padding: "6px 12px",
                      display: "inline-block",
                    }}
                  >
                    <span style={{ fontSize: 11, fontWeight: 700, color: "#fff" }}>
                      ✓ Saved
                    </span>
                  </div>
                ) : (
                  <div
                    style={{
                      background: "#374151",
                      borderRadius: 8,
                      padding: "6px 12px",
                      display: "inline-block",
                    }}
                  >
                    <span style={{ fontSize: 11, color: "#9CA3AF" }}>Add your note below</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {cfg.isHelp && (
            <div
              style={{
                background: "#FAF5FF",
                borderBottom: "1px solid #EDE9FE",
                padding: "14px 36px",
              }}
            >
              <p style={{ margin: 0, fontSize: 13, color: "#6D28D9", fontWeight: 500 }}>
                ⚡ Help request — Shape status and help field update when you submit your note.
              </p>
            </div>
          )}

          <div
            style={{
              padding: "24px 36px",
              borderBottom: "1px solid #F3F4F6",
              background: "#FAFAFA",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: "50%",
                  background: "#111827",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <span style={{ fontSize: 17, fontWeight: 700, color: "#fff" }}>{initials}</span>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: "0 0 2px", fontSize: 17, fontWeight: 700, color: "#111827" }}>
                  {params.leadName}
                </p>
                <p style={{ margin: 0, fontSize: 13, color: "#6B7280" }}>{params.leadPhone}</p>
              </div>
              <div style={{ textAlign: "right" }}>
                <p
                  style={{
                    margin: "0 0 2px",
                    fontSize: 10,
                    fontWeight: 700,
                    color: "#9CA3AF",
                    textTransform: "uppercase",
                    letterSpacing: 1,
                  }}
                >
                  Loan Officer
                </p>
                <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 600, color: "#111827" }}>
                  {params.loName}
                </p>
                <p style={{ margin: 0, fontSize: 11, color: "#D1D5DB" }}>Lead #{params.leadId}</p>
              </div>
            </div>
          </div>

          <div
            style={{
              background: cfg.light,
              borderBottom: `1px solid ${cfg.border}`,
              padding: "14px 36px",
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: cfg.color,
                flexShrink: 0,
              }}
            />
            <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: cfg.text }}>
              Status set to: <strong>{cfg.label}</strong>
            </p>
            {statusSyncing ? (
              <p style={{ margin: "4px 0 0", fontSize: 12, color: cfg.text }}>
                <Spinner color={cfg.color} /> Updating Shape CRM…
              </p>
            ) : statusSynced ? (
              <p style={{ margin: "4px 0 0", fontSize: 12, color: cfg.text }}>
                ✓ Status saved in Shape CRM
              </p>
            ) : statusSyncError ? (
              <p style={{ margin: "4px 0 0", fontSize: 12, color: "#B91C1C" }}>
                {statusSyncError}
              </p>
            ) : null}
          </div>

          <div style={{ padding: "28px 36px 32px" }}>
            <div style={{ marginBottom: 12 }}>
              <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 700, color: "#111827" }}>
                Add a call note
                <span
                  style={{ fontWeight: 400, color: "#9CA3AF", fontSize: 13, marginLeft: 6 }}
                >
                  (optional)
                </span>
              </p>
              <p style={{ margin: 0, fontSize: 12, color: "#9CA3AF" }}>
                This will be saved as a note on the lead record in Shape CRM.
              </p>
            </div>

            <textarea
              className="note-textarea"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={noteSubmitted}
              placeholder="e.g. Client seems interested but needs to check credit score. Scheduled callback for Thursday 10am."
              rows={4}
              style={{
                width: "100%",
                padding: "14px 16px",
                fontSize: 14,
                color: "#111827",
                background: noteSubmitted ? "#F9FAFB" : "#fff",
                border: "1.5px solid #E5E7EB",
                borderRadius: 10,
                resize: "vertical",
                fontFamily: "inherit",
                lineHeight: 1.6,
                boxSizing: "border-box",
                transition: "border-color 0.15s",
                opacity: noteSubmitted ? 0.6 : 1,
              }}
            />

            {noteSubmitted ? (
              <div
                style={{
                  marginTop: 12,
                  background: "#F0FDF4",
                  border: "1px solid #BBF7D0",
                  borderRadius: 10,
                  padding: "14px 18px",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <span style={{ fontSize: 18 }}>✅</span>
                <div>
                  <p style={{ margin: "0 0 2px", fontSize: 14, fontWeight: 700, color: "#15803D" }}>
                    Note saved
                  </p>
                  <p style={{ margin: 0, fontSize: 12, color: "#16A34A" }}>
                    Successfully added to the lead record in Shape CRM.
                  </p>
                </div>
              </div>
            ) : (
              <button
                className="submit-btn"
                type="button"
                onClick={handleSubmit}
                disabled={noteSubmitted || noteLoading}
                style={{
                  marginTop: 12,
                  width: "100%",
                  padding: "15px 20px",
                  background: noteSubmitted ? "#E5E7EB" : cfg.color,
                  color: noteSubmitted ? "#9CA3AF" : "#fff",
                  border: "none",
                  borderRadius: 10,
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: noteSubmitted ? "not-allowed" : "pointer",
                  letterSpacing: 0.3,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                {noteLoading && <Spinner color="#fff" />}
                {noteLoading ? "Saving to Shape..." : "Save to Shape CRM"}
              </button>
            )}

            {noteError && (
              <div
                style={{
                  marginTop: 10,
                  background: "#FEF2F2",
                  border: "1px solid #FECACA",
                  borderRadius: 8,
                  padding: "10px 14px",
                }}
              >
                <p style={{ margin: 0, fontSize: 13, color: "#B91C1C" }}>
                  ⚠ Failed to save the note. Please try again.
                  {noteErrorMessage ? (
                    <span style={{ display: "block", marginTop: 8, fontSize: 12, color: "#991B1B" }}>
                      {noteErrorMessage}
                    </span>
                  ) : null}
                </p>
              </div>
            )}
          </div>
        </div>

        <p style={{ textAlign: "center", fontSize: 11, color: "#9CA3AF", marginTop: 20 }}>
          Disposition logged at{" "}
          {new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · Lead #
          {params.leadId} · Shape CRM
        </p>
      </div>
    </div>
  );
}
