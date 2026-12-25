"use client";

import { useState } from "react";
import ProtectedRoute from "../../../components/ProtectedRoute.jsx";
import { createUser } from "../../../lib/api.js";

const empty = { name: "", email: "", password: "", role: "seller" };
const roles = ["admin"];

export default function NewUser() {
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      const res = await createUser(form);
      setForm(empty);
      setMessage(`${res.data.role} account created: ${res.data.email}`);
    } catch (err) {
      setError(err.response?.data?.error || "Could not create account.");
    }
  }

  return (
    <ProtectedRoute roles={roles}>
      <div className="auth-page">
        <div className="auth-page-inner">
          <h1>Add user</h1>
          <form className="auth-form" onSubmit={handleSubmit}>
            {error && <div className="error-banner">{error}</div>}
            {message && <div role="status">{message}</div>}
            <label>Full name<input required value={form.name} onChange={set("name")} /></label>
            <label>Email<input type="email" required value={form.email} onChange={set("email")} /></label>
            <label>Password<input required minLength={6} value={form.password} onChange={set("password")} /></label>
            <label>
              Role
              <select value={form.role} onChange={set("role")}>
                <option value="seller">Seller</option>
                <option value="admin">Admin</option>
                <option value="guest">Customer</option>
              </select>
            </label>
            <button type="submit">Create account</button>
          </form>
        </div>
      </div>
    </ProtectedRoute>
  );
}
