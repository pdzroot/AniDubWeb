import React from 'react';

export default function Navbar({
  query,
  onQueryChange,
  onSearch,
  onGoHome,
  activeTab,
  onTabChange,
  watchlistCount,
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onSearch(query);
  };

  return (
    <header className="navbar">
      <div className="nav-inner">
        <button type="button" className="brand" onClick={onGoHome}>
          <span className="brand-dot" />
          AniDub<span>Flix</span>
        </button>

        <nav className="nav-links" aria-label="Primary navigation">
          <button
            type="button"
            className={activeTab === 'home' ? 'nav-btn active' : 'nav-btn'}
            onClick={() => onTabChange('home')}
          >
            Home
          </button>
          <button
            type="button"
            className={activeTab === 'search' ? 'nav-btn active' : 'nav-btn'}
            onClick={() => onTabChange('search')}
          >
            Search
          </button>
          <button
            type="button"
            className={activeTab === 'watchlist' ? 'nav-btn active' : 'nav-btn'}
            onClick={() => onTabChange('watchlist')}
          >
            List
            {watchlistCount > 0 && <span className="badge">{watchlistCount}</span>}
          </button>
        </nav>

        <form className="search-form" onSubmit={handleSubmit} role="search">
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search anime..."
            maxLength={80}
            aria-label="Search anime"
          />
          <button type="submit">Search</button>
        </form>
      </div>
    </header>
  );
}
