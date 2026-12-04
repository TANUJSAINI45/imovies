import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Film, MapPin, Search, Sparkles, Star, Ticket, X } from 'lucide-react';
import api from '../api/axios';
import MovieCard from '../components/MovieCard';

const Home = () => {
  const [movies, setMovies] = useState([]);
  const [filters, setFilters] = useState({ genres: [], languages: [], cities: [] });
  const [search, setSearch] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [selectedCity, setSelectedCity] = useState('All');
  const [loading, setLoading] = useState(true);
  const [featuredIndex, setFeaturedIndex] = useState(0);

  useEffect(() => {
    const fetchMovies = async () => {
      try {
        setLoading(true);
        const params = {};
        if (search.trim()) params.search = search.trim();
        if (selectedGenre !== 'All') params.genre = selectedGenre;
        if (selectedLanguage !== 'All') params.language = selectedLanguage;
        if (selectedCity !== 'All') params.city = selectedCity;

        const { data } = await api.get('/movies', { params });
        setMovies(data.movies || []);
        if (data.filters) {
          setFilters(data.filters);
        }
      } catch (err) {
        console.error('Failed to load movies:', err);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchMovies, 200);
    return () => clearTimeout(timer);
  }, [search, selectedGenre, selectedLanguage, selectedCity]);

  const featuredMovies = movies.filter((m) => m.featured);
  const heroMovie =
    featuredMovies[featuredIndex % Math.max(featuredMovies.length, 1)] || movies[0];

  const hasActiveFilters =
    search.trim() !== '' ||
    selectedGenre !== 'All' ||
    selectedLanguage !== 'All' ||
    selectedCity !== 'All';

  const clearFilters = () => {
    setSearch('');
    setSelectedGenre('All');
    setSelectedLanguage('All');
    setSelectedCity('All');
  };

  return (
    <div className="pb-16">
      {/* Hero Featured Banner */}
      {heroMovie && (
        <section className="relative overflow-hidden border-b border-slate-800/80">
          <div className="absolute inset-0">
            <img
              src={heroMovie.bannerUrl || heroMovie.posterUrl}
              alt={heroMovie.title}
              className="w-full h-full object-cover opacity-35 scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/85 to-slate-950/40" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/60" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
            <div className="max-w-2xl space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-600/20 border border-rose-500/40 text-rose-300 text-xs font-semibold uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                Now Showing • Featured Premiere
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-white">
                {heroMovie.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-300">
                <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
                  <Star className="h-4 w-4 fill-amber-400" />
                  {Number(heroMovie.rating || 8.5).toFixed(1)} / 10
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-4 w-4 text-rose-400" />
                  {heroMovie.duration} mins
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-800/90 border border-slate-700 text-xs font-semibold">
                  {heroMovie.language}
                </span>
                <span className="text-slate-400">{(heroMovie.genre || []).join(' • ')}</span>
              </div>

              <p className="text-slate-300 text-sm sm:text-base leading-relaxed line-clamp-3">
                {heroMovie.description}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to={`/movies/${heroMovie._id}`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-lg shadow-rose-600/30 transition-all"
                >
                  <Ticket className="h-4 w-4" />
                  Book Tickets Now
                </Link>

                {featuredMovies.length > 1 && (
                  <div className="flex items-center gap-2 ml-2">
                    {featuredMovies.map((m, idx) => (
                      <button
                        key={m._id}
                        type="button"
                        onClick={() => setFeaturedIndex(idx)}
                        aria-label={`View featured movie ${m.title}`}
                        className={`h-2 rounded-full transition-all ${
                          idx === featuredIndex % featuredMovies.length
                            ? 'w-7 bg-rose-500'
                            : 'w-2 bg-slate-600 hover:bg-slate-400'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Search & Filter Controls */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        <div className="flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between bg-slate-900/75 border border-slate-800 rounded-2xl p-4">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search movies by title, genre, or storyline..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
            />
          </div>

          {/* City & Language Dropdowns */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
              <MapPin className="h-4 w-4 text-rose-400" />
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="bg-transparent text-sm text-slate-200 focus:outline-none"
              >
                <option value="All" className="bg-slate-900">
                  All Cities
                </option>
                {filters.cities.map((city) => (
                  <option key={city} value={city} className="bg-slate-900">
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-rose-500"
            >
              <option value="All" className="bg-slate-900">
                All Languages
              </option>
              {filters.languages.map((lang) => (
                <option key={lang} value={lang} className="bg-slate-900">
                  {lang}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors"
              >
                <X className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Genre Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {['All', ...filters.genres].map((genre) => {
            const active = selectedGenre === genre;
            return (
              <button
                key={genre}
                type="button"
                onClick={() => setSelectedGenre(genre)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-all ${
                  active
                    ? 'bg-rose-600 border-rose-500 text-white shadow-md shadow-rose-600/25'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>

        {/* Movie Grid */}
        <div>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Film className="h-5 w-5 text-rose-500" />
              {selectedCity !== 'All' ? `Movies in ${selectedCity}` : 'Now Playing in Theaters'}
            </h2>
            <span className="text-xs text-slate-400">{movies.length} title(s)</span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="h-96 rounded-2xl bg-slate-900 border border-slate-800 animate-pulse"
                />
              ))}
            </div>
          ) : movies.length === 0 ? (
            <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-12 text-center space-y-3">
              <p className="text-lg font-semibold text-slate-200">No movies match your filters</p>
              <p className="text-sm text-slate-400">
                Try clearing your search or choosing a different city or genre.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="px-5 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold"
              >
                Show All Movies
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {movies.map((movie) => (
                <MovieCard key={movie._id} movie={movie} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Home;
