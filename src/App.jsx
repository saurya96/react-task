import React, { useEffect, useState, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import axios from 'axios';
import Header from './components/Header';
import Carousel from './components/Carousel';
import MovieCard from './components/MovieCard';
import MovieDetails from './components/MovieDetails';
import { initialize } from './reducers/movieReducer';
import { clearSelectedMovie } from './reducers/selectedMovieReducer';
import './App.css';
import fallbackMovies from './assets/fallbackMovies.json';

const API_KEY = 'e366d974f73ae203397850eadc7bce1f';
const BASE_URL = 'https://api.themoviedb.org/3';
const API_TIMEOUT = 20000;
const RETRY_ATTEMPTS = 2;

function App() {
  const dispatch = useDispatch();
  const movies = useSelector(state => state.movies);
  const selectedMovie = useSelector(state => state.selectedMovie);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const fetchPopularMovies = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotice(null);
    dispatch(initialize(fallbackMovies));
    setNotice('Loading curated selections while we reach TMDb...');

    for (let attempt = 1; attempt <= RETRY_ATTEMPTS; attempt += 1) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT);

      try {
        const response = await axios.get(
          `${BASE_URL}/movie/popular`,
          {
            params: {
              api_key: API_KEY,
              language: 'en-US',
              page: 1
            },
            signal: controller.signal
          }
        );

        clearTimeout(timeoutId);

        if (response.data?.results?.length) {
          dispatch(initialize(response.data.results));
          setError(null);
          setNotice(null);
          break;
        }

        if (attempt === RETRY_ATTEMPTS) {
          setNotice('Popular movies are temporarily unavailable. Showing curated offline picks.');
        }
      } catch (fetchError) {
        clearTimeout(timeoutId);
        console.error('Error fetching popular movies:', fetchError);
        const timeoutError = fetchError.code === 'ECONNABORTED'
          || fetchError.code === 'ETIMEDOUT'
          || fetchError.name === 'CanceledError'
          || (typeof fetchError.message === 'string' && fetchError.message.toLowerCase().includes('timeout'));

        if (timeoutError) {
          setError(null);
          setNotice('Still waiting on TMDb. Showing curated offline picks for now.');
          break;
        }

        if (attempt === RETRY_ATTEMPTS) {
          const apiMessage = fetchError.response?.data?.status_message;
          const sanitizedMessage = apiMessage && apiMessage.toLowerCase().includes('timeout')
            ? null
            : apiMessage;

          if (sanitizedMessage) {
            setError(sanitizedMessage);
            setNotice(null);
          } else {
            setError('Failed to load popular movies. Showing offline picks instead.');
            setNotice(null);
          }
        } else {
          await new Promise(resolve => setTimeout(resolve, attempt * 1500));
        }
      }
    }

    setLoading(false);
  }, [dispatch]);

  useEffect(() => {
    fetchPopularMovies();
  }, [fetchPopularMovies]);

  const handleCloseDetails = () => {
    dispatch(clearSelectedMovie());
  };

  if (selectedMovie) {
    return <MovieDetails movie={selectedMovie} onClose={handleCloseDetails} />;
  }

  const topEightMovies = movies.slice(0, 8);

  return (
    <div className="app">
      <Header />

      <main className="main-content" id="home">
        {loading && (
          <div className="status-message loading">Loading popular movies…</div>
        )}

        {notice && !error && (
          <div className="status-message notice">{notice}</div>
        )}

        {error && (
          <div className="status-message error">
            <span>{error}</span>
            <button type="button" onClick={fetchPopularMovies} disabled={loading}>
              {loading ? 'Retrying…' : 'Retry'}
            </button>
          </div>
        )}

        {topEightMovies.length > 0 && (
          <section className="carousel-section" aria-label="Featured Movies">
            <Carousel items={topEightMovies} />
          </section>
        )}

        <section className="movies-grid" id="movies" aria-label="All Movies">
          {!loading && movies.length === 0 && (
            <div className="status-message">No movies available right now.</div>
          )}

          {movies.map(movie => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </section>
      </main>
    </div>
  );
}

export default App;
