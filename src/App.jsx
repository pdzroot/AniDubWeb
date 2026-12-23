import React, { useEffect, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import AnimeCard from './components/AnimeCard.jsx';
import AnimeModal from './components/AnimeModal.jsx';
import { fetchTrendingAnime, searchAnime } from './utils/api.js';

const WATCHLIST_KEY = 'anidubweb_watchlist_v1';

function loadWatchlist() {
  try {
    const raw = localStorage.getItem(WATCHLIST_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [animeList, setAnimeList] = useState([]);
  const [watchlist, setWatchlist] = useState(loadWatchlist);
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('home');
  const [heading, setHeading] = useState('Trending Anime');
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [source, setSource] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [watchlist]);

  useEffect(() => {
    loadTrending();
  }, []);

  async function loadTrending() {
    setLoading(true);
    setError('');
    setHeading('Trending Anime');
    try {
      const res = await fetchTrendingAnime();
      setAnimeList(res.items);
      setSource(res.source);
    } catch {
      setError('Could not load anime right now. Please try again in a moment.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(term) {
    const clean = term.trim();
    setActiveTab('home');
    if (!clean) {
      loadTrending();
      return;
    }
    setLoading(true);
    setError('');
    setHeading(`Search results for "${clean}"`);
    try {
      const res = await searchAnime(clean);
      setAnimeList(res.items);
      setSource(res.source);
    } catch {
      setError('Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleToggleSave(anime) {
    setWatchlist((prev) => {
      const exists = prev.some((item) => item.id === anime.id);
      if (exists) return prev.filter((item) => item.id !== anime.id);
      return [anime, ...prev];
    });
  }

  function isSaved(id) {
    return watchlist.some((item) => item.id === id);
  }

  const displayedList = activeTab === 'watchlist' ? watchlist : animeList;
  const heroAnime = animeList[0];

  return (
    <div className="app">
      <Navbar
        query={query}
        onQueryChange={setQuery}
        onSearch={handleSearch}
        onGoHome={() => {
          setQuery('');
          setActiveTab('home');
          loadTrending();
        }}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        watchlistCount={watchlist.length}
      />

      <main className="container">
        {activeTab === 'home' && heroAnime && !loading && (
          <section className="hero">
            <div className="hero-content">
              <span className="hero-kicker">Featured Top Anime</span>
              <h1>{heroAnime.title}</h1>
              <p>{heroAnime.synopsis.slice(0, 220)}{heroAnime.synopsis.length > 220 ? '…' : ''}</p>
              <div className="hero-actions">
                <button type="button" className="btn-primary" onClick={() => setSelected(heroAnime)}>
                  View Details
                </button>
                <button
                  type="button"
                  className={isSaved(heroAnime.id) ? 'btn-saved' : 'btn-ghost'}
                  onClick={() => handleToggleSave(heroAnime)}
                >
                  {isSaved(heroAnime.id) ? 'In Watchlist' : '+ Watchlist'}
                </button>
              </div>
            </div>
            {heroAnime.poster && (
              <div className="hero-poster">
                <img src={heroAnime.poster} alt={heroAnime.title} />
              </div>
            )}
          </section>
        )}

        <section className="section">
          <div className="section-header">
            <h2>{activeTab === 'watchlist' ? 'Your Watchlist' : heading}</h2>
            {source && activeTab === 'home' && (
              <span className="source-pill">
                Source: {source === 'railway' ? 'Secure Proxy' : 'Jikan Public API'}
              </span>
            )}
          </div>

          {error && <div className="status-box error">{error}</div>}

          {loading && activeTab === 'home' ? (
            <div className="grid">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="skeleton-card" />
              ))}
            </div>
          ) : displayedList.length === 0 ? (
            <div className="status-box">
              {activeTab === 'watchlist'
                ? 'Your watchlist is empty. Click "+ List" on any anime to save it here.'
                : 'No anime found. Try another search term.'}
            </div>
          ) : (
            <div className="grid">
              {displayedList.map((anime) => (
                <AnimeCard
                  key={anime.id}
                  anime={anime}
                  isSaved={isSaved(anime.id)}
                  onSelect={setSelected}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="footer">
        <p>AniDubWeb • Hosted on Cloudflare Pages • Secure Proxy Ready</p>
      </footer>

      <AnimeModal
        anime={selected}
        isSaved={selected ? isSaved(selected.id) : false}
        onClose={() => setSelected(null)}
        onToggleSave={handleToggleSave}
      />
    </div>
  );
}
