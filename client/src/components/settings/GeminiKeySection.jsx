// Settings card: add, update or remove the Gemini API key. A form with a controlled input.
import { useState } from "react";
import { ExternalLink, Key } from "lucide-react";
import { apiFetch } from "../../utils/api";
import { IconBadge } from "../common/IconBadge";

const GEMINI_KEY_URL = "https://aistudio.google.com/apikey";

// Step-by-step help, shown next to the form.
function GeminiKeySteps() {
  return (
    <div className="settings-steps">
      <a className="btn btn-solid" href={GEMINI_KEY_URL} target="_blank" rel="noreferrer">
        Get a free Gemini API key <ExternalLink size={14} aria-hidden="true" />
      </a>
      <ol>
        <li>Open the link above and sign in with any Google account.</li>
        <li>Accept the terms if Google asks.</li>
        <li>Click <strong>Create API key</strong>. If asked, name the key and choose or create a project.</li>
        <li>Copy the key.</li>
        <li>Come back here, paste it below and click <strong>Save key</strong>.</li>
      </ol>
      <p className="settings-card-hint">No credit card needed for the free tier. Treat the key like a password: never share it.</p>
    </div>
  );
}

// Props: hasKey = is a key already saved?; onChange = tells the parent when that changes.
export function GeminiKeySection({ hasKey, onChange }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const [status, setStatus] = useState(null); // null | "saving" | "error"
  const [errorMsg, setErrorMsg] = useState("");

  function save(e) {
    e.preventDefault();
    if (!value.trim()) return;
    setStatus("saving");
    apiFetch("/api/user/gemini-key", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: value.trim() }),
    })
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) {
          setStatus("error");
          setErrorMsg(data.message || "Couldn't save that key.");
          return;
        }
        setValue("");
        setEditing(false);
        setStatus(null);
        onChange(true);
      })
      .catch(() => {
        setStatus("error");
        setErrorMsg("Couldn't reach the server.");
      });
  }

  function remove() {
    apiFetch("/api/user/gemini-key", { method: "DELETE" }).then(() => onChange(false));
  }

  const showForm = editing || !hasKey;

  return (
    <div className="dashboard-panel">
      <div className="dashboard-panel-head">
        <div className="dashboard-panel-head-title">
          <IconBadge icon={Key} tone="amber" />
          <h2>AI provider</h2>
        </div>
      </div>
      <h3 className="settings-card-title">Gemini</h3>
      <p className="settings-card-hint">Use your own Gemini API quota for repository analysis.</p>

      {showForm && <GeminiKeySteps />}

      {showForm ? (
        <form className="settings-row" onSubmit={save}>
          <input
            type="password"
            className="settings-input"
            placeholder="Paste your Gemini API key"
            aria-label="Gemini API key"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            autoComplete="off"
            autoFocus={editing}
          />
          <button type="submit" className="btn btn-solid" disabled={status === "saving" || !value.trim()}>
            {status === "saving" ? "Checking…" : "Save key"}
          </button>
          {hasKey && (
            <button type="button" className="settings-link" onClick={() => { setEditing(false); setValue(""); setStatus(null); }}>
              Cancel
            </button>
          )}
        </form>
      ) : (
        <div className="settings-row">
          <span className="settings-key-mask">••••••••••••••••••••••</span>
          <button type="button" className="btn btn-ghost" onClick={() => setEditing(true)}>Update key</button>
          <button type="button" className="settings-link settings-link-destructive" onClick={remove}>Remove</button>
        </div>
      )}

      {status === "error" && <p className="settings-error">{errorMsg}</p>}
      <p className="settings-security-hint">Your key is encrypted and never exposed to the client.</p>
    </div>
  );
}
