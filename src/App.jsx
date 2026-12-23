import React, { useEffect, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import AnimeCard from './components/AnimeCard.jsx';
import AnimeModal from './components/AnimeModal.jsx';
import { fetchTrendingAnime, searchAnime } from './utils/api.js';

const WATCHLIST_KEY = 'anidubflix_watchlist_v1';
const HISTORY_KEY = 'anidubflix_history_v1';

const LANGUAGES = [
  { name: 'Hindi', native: 'हिन्दी' },
  { name: 'Tamil', native: 'தமிழ்' },
  { name: 'Telugu', native: 'తెలుగు' },
  { name: 'English', native: 'English' },
  { name: 'Japanese', native: '日本語' },
];

function loadList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function NavIcon({ type }) {
  if (type === 'home') {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
      </svg>
    );
  }
  if (type === 'search') {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
    );
  }
  if (type === 'series') {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="5" width="18" height="12" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </svg>
    );
  }
  if (type === 'movies') {
    return (
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M7 4v16M17 4v16M3 12h18" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4-7 4z" />
    </svg>
  );
}

export default function App() {
  const [animeList, setAnimeList] = useState([]);
  const [watchlist, setWatchlist] = useState(() => loadList(WATCHLIST_KEY));
  const [history, setHistory] = useState(() => loadList(HISTORY_KEY));
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('home');
  const [selectedLang, setSelectedLang] = useState('Hindi');
  const [heading, setHeading] = useState('Trending Anime');
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    try { localStorage.setItem(WATCHLIST_KEY, JSON.stringify(watchlist)); } catch {}
  }, [watchlist]);

  useEffect(() => {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 12))); } catch {}
  }, [history]);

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
    } catch {
      setError('Could not load anime right now. Please try again in a moment.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(term) {
    const clean = term.trim();
    setActiveTab('search');
    if (!clean) {
      loadTrending();
      return;
    }
    setLoading(true);
    setError('');
    setHeading(`Results for "${clean}"`);
    try {
      const res = await searchAnime(clean);
      setAnimeList(res.items);
    } catch {
      setError('Search failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  function handleSelectAnime(anime) {
    setSelected(anime);
    setHistory((prev) => [anime, ...prev.filter((i) => i.id !== anime.id)].slice(0, 12));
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

  const seriesList = animeList.filter((a) => String(a.type).toLowerCase() !== 'movie');
  const moviesList = animeList.filter((a) => String(a.type).toLowerCase() === 'movie');

  let displayedList = animeList;
  let sectionTitle = heading;
  if (activeTab === 'series') {
    displayedList = seriesList.length ? seriesList : animeList;
    sectionTitle = 'Series';
  } else if (activeTab === 'movies') {
    displayedList = moviesList.length ? moviesList : animeList;
    sectionTitle = 'Movies';
  } else if (activeTab === 'watchlist') {
    displayedList = watchlist;
    sectionTitle = 'My List';
  }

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
        {activeTab === 'search' && (
          <form
            className="mobile-search-box"
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch(query);
            }}
          >
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search anime..."
              maxLength={80}
              aria-label="Search anime"
            />
            <button type="submit">Search</button>
          </form>
        )}

        {activeTab === 'home' && (
          <>
            <section className="lang-hub">
              <div className="lang-hub-head">
                <span>Selected language:</span>
                <span className="lang-hub-pill">{selectedLang}</span>
              </div>
              <div className="lang-hub-grid">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.name}
                    type="button"
                    className={selectedLang === l.name ? 'lang-hub-btn active' : 'lang-hub-btn'}
                    onClick={() => setSelectedLang(l.name)}
                  >
                    <strong>{l.name}</strong>
                    <span>{l.native}</span>
                  </button>
                ))}
              </div>
            </section>

            {history.length > 0 && (
              <section className="section">
                <div className="section-header">
                  <h2 className="accent-heading">Watch History</h2>
                  <button type="button" className="clear-btn" onClick={() => setHistory([])}>
                    Clear
                  </button>
                </div>
                <div className="history-row">
                  {history.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="history-card"
                      onClick={() => handleSelectAnime(item)}
                    >
                      {item.poster && <img src={item.poster} alt={item.title} loading="lazy" />}
                      <span>{item.title}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        <section className="section">
          <div className="section-header">
            <h2 className="accent-heading">{sectionTitle}</h2>
          </div>

          {error && <div className="status-box error">{error}</div>}

          {loading && activeTab !== 'watchlist' ? (
            <div className="grid">
              {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="skeleton-card" />
              ))}
            </div>
          ) : displayedList.length === 0 ? (
            <div className="status-box">
              {activeTab === 'watchlist'
                ? 'Your list is empty. Tap "+ List" on any anime to save it here.'
                : 'No anime found. Try another search.'}
            </div>
          ) : (
            <div className="grid">
              {displayedList.map((anime) => (
                <AnimeCard
                  key={anime.id}
                  anime={anime}
                  isSaved={isSaved(anime.id)}
                  onSelect={handleSelectAnime}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="footer">
        <p>AniDubFlix • Hindi Dub &amp; Sub Anime</p>
      </footer>

      <nav className="bottom-taskbar" aria-label="Bottom navigation">
        {[
          { id: 'home', label: 'HOME' },
          { id: 'search', label: 'SEARCH' },
          { id: 'series', label: 'SERIES' },
          { id: 'movies', label: 'MOVIES' },
          { id: 'watchlist', label: 'LIST' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={activeTab === tab.id ? 'task-btn active' : 'task-btn'}
            onClick={() => {
              setActiveTab(tab.id);
              if (tab.id === 'home' && heading !== 'Trending Anime') loadTrending();
            }}
          >
            <NavIcon type={tab.id} />
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>

      <AnimeModal
        anime={selected}
        isSaved={selected ? isSaved(selected.id) : false}
        onClose={() => setSelected(null)}
        onToggleSave={handleToggleSave}
      />
    </div>
  );
}
