"use client";

import { useState } from "react";
import ProtectedRoute from "../../components/ProtectedRoute.jsx";
import { changePassword } from "../../lib/api.js";

const empty = { current: "", next: "", confirm: "" };
const labels = { current: "Current password", next: "New password", confirm: "Confirm new password" };

export default function Account() {
  const [form, setForm] = useState(empty);
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (form.next !== form.confirm) return setError("New passwords do not match.");
    try {
      await changePassword(form.current, form.next);
      setForm(empty);
      setMessage("Password changed.");
    } catch (err) {
      setError(err.response?.data?.error || "Could not change password.");
    }
  }

  return (
    <ProtectedRoute>
      <div className="auth-page">
        <div className="auth-page-inner">
          <h1>Change password</h1>
          <form className="auth-form" onSubmit={handleSubmit}>
            {error && <div className="error-banner">{error}</div>}
            {message && <div role="status">{message}</div>}
            {Object.keys(labels).map((key) => (
              <label key={key}>
                {labels[key]}
                <input
                  type={show ? "text" : "password"}
                  required
                  minLength={key === "current" ? undefined : 6}
                  value={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                />
              </label>
            ))}
            <label>
              <input type="checkbox" checked={show} onChange={() => setShow(!show)} /> Show passwords
            </label>
            <button type="submit">Change password</button>
          </form>
        </div>
      </div>
    </ProtectedRoute>
  );
}
