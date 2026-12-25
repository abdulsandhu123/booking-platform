"use client";

import { useEffect, useState } from "react";
import SearchBar from "../components/SearchBar.jsx";
import PropertyCard from "../components/PropertyCard.jsx";
import { searchProperties } from "../lib/api.js";

export default function Home() {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function runSearch(params = {}) {
    setLoading(true);
    setError("");
    try {
      const cleaned = Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== "" && v != null)
      );
      const res = await searchProperties(cleaned);
      setProperties(res.data.properties);
    } catch (err) {
      setError("Stays could not be loaded. Please try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    runSearch();
  }, []);

  return (
    <div>
      <section className="hero">
        <svg className="balloon" viewBox="0 0 60 90" aria-hidden="true">
          <path d="M30 2C13 2 3 15 3 29c0 16 17 28 22 35h10c5-7 22-19 22-35C57 15 47 2 30 2Z" fill="#e8774a" />
          <path d="M30 2C21 8 17 18 17 29c0 15 7 27 11 35h4c4-8 11-20 11-35C43 18 39 8 30 2Z" fill="#ffd98a" />
          <path d="M25 64l2 13M35 64l-2 13" stroke="#fff" strokeWidth="1.5" />
          <rect x="23" y="76" width="14" height="11" rx="3" fill="#b9825a" />
        </svg>
        <div className="hero-inner">
          <h1>Book the stay. Skip the guesswork.</h1>
          <p className="lead">
            Pick your dates and see only the places that are free for them.
          </p>
        </div>
      </section>

      <div className="container">
        <SearchBar onSearch={runSearch} />

        <div className="section-heading">
          <h2 style={{ margin: 0 }}>Available stays</h2>
          {!loading && !error && (
            <span className="count mono">{properties.length} listed</span>
          )}
        </div>

        {loading && <p className="muted">Loading properties…</p>}
        {error && (
          <div className="error-banner" role="alert">
            {error} <button type="button" onClick={() => runSearch()}>Try again</button>
          </div>
        )}
        {!loading && !error && properties.length === 0 && (
          <div className="empty-state">
            <p>No stays match those dates or filters.</p>
            <p className="muted">Try widening your search.</p>
          </div>
        )}

        <div className="grid">
          {properties.map((p) => (
            <PropertyCard key={p._id} property={p} />
          ))}
        </div>
      </div>
    </div>
  );
}
