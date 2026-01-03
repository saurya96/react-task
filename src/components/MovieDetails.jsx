import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_KEY = 'e366d974f73ae203397850eadc7bce1f';
const BASE_URL = 'https://api.themoviedb.org/3';

const MovieDetails = ({ movie, onClose }) => {
  const isOffline = Boolean(movie?.isOffline);
  const [details, setDetails] = useState(isOffline ? movie : null);
  const [cast, setCast] = useState(isOffline ? movie?.cast || [] : []);
  const [videos, setVideos] = useState(isOffline ? movie?.videos || [] : []);
  const [loading, setLoading] = useState(isOffline ? false : true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!movie) {
      return;
    }

    if (movie.isOffline) {
      setDetails(movie);
      setCast(movie.cast || []);
      setVideos(movie.videos || []);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();

    const fetchMovieDetails = async () => {
      try {
        setLoading(true);
        setError(null);

        const [detailsResponse, creditsResponse, videosResponse] = await Promise.all([
          axios.get(`${BASE_URL}/movie/${movie.id}`, {
            params: {
              api_key: API_KEY,
              language: 'en-US'
            },
            signal: controller.signal,
            timeout: 20000
          }),
          axios.get(`${BASE_URL}/movie/${movie.id}/credits`, {
            params: {
              api_key: API_KEY
            },
            signal: controller.signal,
            timeout: 20000
          }),
          axios.get(`${BASE_URL}/movie/${movie.id}/videos`, {
            params: {
              api_key: API_KEY
            },
            signal: controller.signal,
            timeout: 20000
          })
        ]);

        setDetails(detailsResponse.data);
        setCast(creditsResponse.data.cast.slice(0, 6));

        const trailers = videosResponse.data.results.filter(
          video => video.type === 'Trailer' && video.site === 'YouTube'
        );
        setVideos(trailers);
      } catch (err) {
        if (err.code === 'ERR_CANCELED' || err.name === 'CanceledError') {
          return;
        }
        console.error('Failed to fetch movie details', err);
        setError('Unable to load extended details. Showing available information.');
        setDetails(prev => prev || movie);
      } finally {
        setLoading(false);
      }
    };

    fetchMovieDetails();

    return () => {
      controller.abort();
    };
  }, [movie]);

  if (!movie) {
    return null;
  }

  if (loading && !details) {
    return (
      <div className="movie-details-modal">
        <div className="movie-details-content">
          <div className="loading">Loading...</div>
        </div>
      </div>
    );
  }

  if (!details) {
    return (
      <div className="movie-details-modal">
        <div className="movie-details-content">
          <div className="error">Details unavailable for this title.</div>
          <button className="close-btn" onClick={onClose}>Close</button>
        </div>
      </div>
    );
  }

  const backdropUrl = details.backdrop_path
    ? `https://image.tmdb.org/t/p/original${details.backdrop_path}`
    : 'https://via.placeholder.com/1920x1080?text=No+Backdrop';

  const posterUrl = details.poster_path
    ? `https://image.tmdb.org/t/p/w500${details.poster_path}`
    : 'https://via.placeholder.com/500x750?text=No+Poster';

  const releaseYear = details.release_date ? new Date(details.release_date).getFullYear() : 'N/A';
  const runtime = details.runtime ? `${details.runtime} min` : 'N/A';
  const rating = details.vote_average ? details.vote_average.toFixed(1) : 'N/A';

  return (
    <div className="movie-details-modal" onClick={onClose}>
      <div className="movie-details-content" onClick={(e) => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose}>✕</button>
        
        <div className="backdrop-hero" style={{ backgroundImage: `url(${backdropUrl})` }}>
          <div className="backdrop-overlay"></div>
        </div>

        <div className="details-container">
          <div className="poster-section">
            <img src={posterUrl} alt={details.title} />
          </div>

          <div className="info-section">
            <h1>{details.title}</h1>
            <div className="movie-meta">
              <span className="rating">⭐ {rating}</span>
              <span className="year">{releaseYear}</span>
              <span className="runtime">{runtime}</span>
            </div>

            {error && (
              <div className="details-warning">
                {error}
              </div>
            )}

            {details.genres && details.genres.length > 0 && (
              <div className="genres">
                {details.genres.map(genre => (
                  <span key={genre.id || genre.name} className="genre-tag">{genre.name}</span>
                ))}
              </div>
            )}

            <div className="synopsis">
              <h2>Synopsis</h2>
              <p>{details.overview || 'No synopsis available.'}</p>
            </div>

            {cast.length > 0 && (
              <div className="cast-section">
                <h2>Cast</h2>
                <div className="cast-grid">
                  {cast.map(actor => (
                    <div key={actor.id} className="cast-member">
                      <img 
                        src={actor.profile_path 
                          ? `https://image.tmdb.org/t/p/w185${actor.profile_path}`
                          : 'https://via.placeholder.com/185x278?text=No+Image'
                        }
                        alt={actor.name}
                      />
                      <p className="actor-name">{actor.name}</p>
                      <p className="character-name">{actor.character}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {videos.length > 0 && (
              <div className="trailer-section">
                <h2>Trailer</h2>
                <div className="trailer-container">
                  <iframe
                    width="100%"
                    height="400"
                    src={`https://www.youtube.com/embed/${videos[0].key}`}
                    title={videos[0].name}
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  ></iframe>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MovieDetails;
