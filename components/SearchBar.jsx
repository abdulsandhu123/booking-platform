"use client";

import { useState } from "react";

export default function SearchBar({ onSearch }) {
  const [form, setForm] = useState({
    city: "",
    checkIn: "",
    checkOut: "",
    guests: "",
  });

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (form.checkIn && form.checkOut && form.checkOut <= form.checkIn) {
      alert("Check-out date must be after check-in date");
      return;
    }
    onSearch(form);
  }

  return (
    <form className="search-bar" onSubmit={handleSubmit}>
      <label>
        City
        <input type="text" name="city" placeholder="Lahore, Murree…" value={form.city} onChange={handleChange} />
      </label>
      <label>
        Check-in
        <input type="date" name="checkIn" value={form.checkIn} onChange={handleChange} />
      </label>
      <label>
        Check-out
        <input type="date" name="checkOut" value={form.checkOut} onChange={handleChange} />
      </label>
      <label>
        Guests
        <input type="number" name="guests" min="1" placeholder="Any" value={form.guests} onChange={handleChange} />
      </label>
      <button type="submit">Search</button>
    </form>
  );
}
