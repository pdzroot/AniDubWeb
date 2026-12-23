import React, { useEffect, useRef, useState } from 'react';
import { fetchAnimeDetails, fetchWatchStream } from '../utils/api.js';

export default function AnimeModal({ anime, isSaved, onClose, onToggleSave }) {
  const [details, setDetails] = useState(null);
  const [selectedEp, setSelectedEp] = useState(1);
  const [stream, setStream] = useState(null);
  const [activeLangUrl, setActiveLangUrl] = useState('');
  const [activeLangName, setActiveLangName] = useState('');
  const [loadingStream, setLoadingStream] = useState(false);
  const [streamError, setStreamError] = useState('');
  const playerWrapRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    if (!anime) return;
    setDetails(null);
    setSelectedEp(1);
    setStream(null);
    setActiveLangUrl('');
    setActiveLangName('');
    setStreamError('');

    let cancelled = false;
    fetchAnimeDetails(anime.id)
      .then((d) => {
        if (!cancelled && d) setDetails(d);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [anime]);

  useEffect(() => {
    if (!anime) return;
    let cancelled = false;
    setLoadingStream(true);
    setStreamError('');
    setStream(null);

    const epId = `${anime.id}-ep-${selectedEp}`;
    fetchWatchStream(epId, { provider: 'auto', lang: 'dub' })
      .then((data) => {
        if (cancelled) return;
        setStream(data);
        const langs = Array.isArray(data?.languages) ? data.languages : [];
        const hindi = langs.find((l) => /hindi/i.test(l.language || ''));
        const chosen = hindi || langs[0] || null;
        if (chosen?.url) {
          setActiveLangUrl(chosen.url);
          setActiveLangName(chosen.language || 'Hindi');
        } else if (data?.embedUrl) {
          setActiveLangUrl(data.embedUrl);
          setActiveLangName(data.language || 'HD');
        } else {
          setActiveLangUrl('');
          setActiveLangName('');
        }
      })
      .catch(() => {
        if (!cancelled) setStreamError('Stream could not load right now. Try another episode.');
      })
      .finally(() => {
        if (!cancelled) setLoadingStream(false);
      });

    return () => {
      cancelled = true;
    };
  }, [anime, selectedEp]);

  async function handleFullscreen() {
    const el = playerWrapRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        if (screen.orientation?.unlock) screen.orientation.unlock();
      } else {
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
        if (screen.orientation?.lock) {
          screen.orientation.lock('landscape').catch(() => {});
        }
      }
    } catch {
      // Ignore fullscreen errors on unsupported browsers
    }
  }

  if (!anime) return null;

  const info = details || anime;
  const epCount = Math.min(Number(info.episodes) || 12, 24);
  const episodes = info.episodeList?.length
    ? info.episodeList
    : Array.from({ length: epCount }, (_, i) => ({ id: `${anime.id}-ep-${i + 1}`, number: i + 1 }));

  const directSource = Array.isArray(stream?.sources) && stream.sources[0]?.url ? stream.sources[0].url : '';
  const languages = Array.isArray(stream?.languages) ? stream.languages : [];

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={info.title}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close modal">
          ×
        </button>

        <div className="player-section">
          <div className="player-wrap" ref={playerWrapRef}>
            {loadingStream ? (
              <div className="player-loading">Loading Episode {selectedEp}...</div>
            ) : directSource ? (
              <video src={directSource} controls autoPlay playsInline />
            ) : activeLangUrl ? (
              <iframe
                src={activeLangUrl}
                title={`${info.title} Episode ${selectedEp}`}
                sandbox="allow-scripts allow-same-origin allow-forms"
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="player-loading">
                {streamError || 'No stream available for this episode yet.'}
              </div>
            )}
          </div>

          <div className="player-meta">
            <div className="player-title">
              {info.title} · Episode {selectedEp}
            </div>
            <div className="player-actions">
              {activeLangName && <span className="player-badge">{activeLangName}</span>}
              <button type="button" className="fs-btn" onClick={handleFullscreen}>
                ⛶ Fullscreen
              </button>
            </div>
          </div>

          {languages.length > 0 && (
            <div className="lang-row">
              {languages.map((track) => (
                <button
                  key={`${track.language}-${track.url}`}
                  type="button"
                  className={activeLangUrl === track.url ? 'lang-btn active' : 'lang-btn'}
                  onClick={() => {
                    setActiveLangUrl(track.url);
                    setActiveLangName(track.language || 'Play');
                  }}
                >
                  {track.language}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="ep-section">
          <h3>Episodes</h3>
          <div className="ep-grid">
            {episodes.map((ep) => {
              const num = Number(ep.number);
              return (
                <button
                  key={ep.id || num}
                  type="button"
                  className={selectedEp === num ? 'ep-btn active' : 'ep-btn'}
                  onClick={() => setSelectedEp(num)}
                >
                  EP {num}
                </button>
              );
            })}
          </div>
        </div>

        <div className="modal-grid">
          <div className="modal-poster">
            {info.poster ? (
              <img src={info.poster} alt={info.title} />
            ) : (
              <div className="poster-fallback">No Image</div>
            )}
          </div>

          <div className="modal-info">
            <h2>{info.title}</h2>
            <div className="modal-stats">
              <span className="pill">★ {info.score}</span>
              <span className="pill">{info.type}</span>
              <span className="pill">{info.episodes} Episodes</span>
              {info.year && <span className="pill">{info.year}</span>}
              {info.hasHindiDub && <span className="pill hindi">Hindi Dub</span>}
            </div>

            {info.genres?.length > 0 && (
              <div className="genre-row">
                {info.genres.map((g) => (
                  <span key={g} className="genre-tag">
                    {g}
                  </span>
                ))}
              </div>
            )}

            <p className="modal-synopsis">{info.synopsis}</p>

            <div className="modal-actions">
              <button
                type="button"
                className={isSaved ? 'btn-saved' : 'btn-primary'}
                onClick={() => onToggleSave(info)}
              >
                {isSaved ? 'Remove from List' : '+ Add to List'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
