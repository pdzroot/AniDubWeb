import React from 'react';

export default function AnimeCard({ anime, isSaved, onSelect, onToggleSave }) {
  return (
    <article className="anime-card">
      <button
        type="button"
        className="card-media"
        onClick={() => onSelect(anime)}
        aria-label={`View details for ${anime.title}`}
      >
        {anime.poster ? (
          <img src={anime.poster} alt={anime.title} loading="lazy" decoding="async" />
        ) : (
          <div className="poster-fallback">No Image</div>
        )}
        <span className="score-pill">★ {anime.score}</span>
      </button>

      <div className="card-body">
        <h3 className="card-title" title={anime.title}>
          {anime.title}
        </h3>
        <div className="card-meta">
          <span>{anime.type}</span>
          <span>•</span>
          <span>{anime.episodes} ep</span>
        </div>
        <div className="card-actions">
          <button type="button" className="btn-ghost" onClick={() => onSelect(anime)}>
            Details
          </button>
          <button
            type="button"
            className={isSaved ? 'btn-saved' : 'btn-primary-sm'}
            onClick={() => onToggleSave(anime)}
          >
            {isSaved ? 'Saved' : '+ List'}
          </button>
        </div>
      </div>
    </article>
  );
}
