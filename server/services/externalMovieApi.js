import env from '../config/env.js';

/**
 * Fetches external movie metadata from TMDB or OMDb if API keys are provided in .env.
 * Falls back gracefully to null when keys are absent or external requests fail.
 */
export const searchExternalMovie = async (query) => {
  if (!query || !query.trim()) return null;

  try {
    if (env.TMDB_API_KEY) {
      const url = `https://api.themoviedb.org/3/search/movie?api_key=${encodeURIComponent(
        env.TMDB_API_KEY
      )}&query=${encodeURIComponent(query.trim())}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const match = data.results?.[0];
        if (match) {
          return {
            source: 'tmdb',
            tmdbId: String(match.id),
            title: match.title,
            description: match.overview,
            rating: Number((match.vote_average || 8.0).toFixed(1)),
            releaseDate: match.release_date || new Date().toISOString().slice(0, 10),
            posterUrl: match.poster_path
              ? `https://image.tmdb.org/t/p/w500${match.poster_path}`
              : null,
            bannerUrl: match.backdrop_path
              ? `https://image.tmdb.org/t/p/original${match.backdrop_path}`
              : null,
          };
        }
      }
    }

    if (env.OMDB_API_KEY) {
      const url = `https://www.omdbapi.com/?apikey=${encodeURIComponent(
        env.OMDB_API_KEY
      )}&t=${encodeURIComponent(query.trim())}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data.Response === 'True') {
          return {
            source: 'omdb',
            title: data.Title,
            description: data.Plot,
            genre: data.Genre ? data.Genre.split(',').map((g) => g.trim()) : ['Drama'],
            language: data.Language ? data.Language.split(',')[0].trim() : 'English',
            duration: parseInt(data.Runtime, 10) || 120,
            rating: parseFloat(data.imdbRating) || 8.0,
            posterUrl: data.Poster && data.Poster !== 'N/A' ? data.Poster : null,
            bannerUrl: data.Poster && data.Poster !== 'N/A' ? data.Poster : null,
            releaseDate: data.Released && data.Released !== 'N/A' ? data.Released : null,
          };
        }
      }
    }

    return null;
  } catch (error) {
    console.warn(`[ExternalMovieAPI] Lookup fallback triggered: ${error.message}`);
    return null;
  }
};
