import React, { useEffect } from 'react';

export default function AnimeModal({ anime, isSaved, onClose, onToggleSave }) {
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!anime) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={anime.title}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close modal">
          ×
        </button>

        <div className="modal-grid">
          <div className="modal-poster">
            {anime.poster ? (
              <img src={anime.poster} alt={anime.title} />
            ) : (
              <div className="poster-fallback">No Image</div>
            )}
          </div>

          <div className="modal-info">
            <h2>{anime.title}</h2>
            {anime.titleJp && <p className="modal-jp">{anime.titleJp}</p>}

            <div className="modal-stats">
              <span className="pill">★ {anime.score}</span>
              <span className="pill">{anime.type}</span>
              <span className="pill">{anime.episodes} Episodes</span>
              <span className="pill">{anime.status}</span>
              {anime.year && <span className="pill">{anime.year}</span>}
            </div>

            {anime.genres.length > 0 && (
              <div className="genre-row">
                {anime.genres.map((g) => (
                  <span key={g} className="genre-tag">
                    {g}
                  </span>
                ))}
              </div>
            )}

            <p className="modal-synopsis">{anime.synopsis}</p>

            <div className="modal-actions">
              <button
                type="button"
                className={isSaved ? 'btn-saved' : 'btn-primary'}
                onClick={() => onToggleSave(anime)}
              >
                {isSaved ? 'Remove from Watchlist' : '+ Add to Watchlist'}
              </button>
            </div>
          </div>
        </div>

        {anime.trailerUrl && (
          <div className="trailer-wrap">
            <h3>Official Trailer</h3>
            <div className="trailer-frame">
              <iframe
                src={anime.trailerUrl}
                title={`${anime.title} trailer`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
