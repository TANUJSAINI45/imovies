import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Heart, MapPin, Star, Users } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const MovieDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isFavorite, toggleWatchlist } = useAuth();

  const [movie, setMovie] = useState(null);
  const [shows, setShows] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedCity, setSelectedCity] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDetails = async () => {
      try {
        setLoading(true);
        const [movieRes, showsRes] = await Promise.all([
          api.get(`/movies/${id}`),
          api.get('/shows', { params: { movieId: id } }),
        ]);

        setMovie(movieRes.data.movie);
        const fetchedShows = showsRes.data.shows || [];
        setShows(fetchedShows);

        if (fetchedShows.length > 0) {
          const firstDate = new Date(fetchedShows[0].showDate).toISOString().slice(0, 10);
          setSelectedDate(firstDate);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load movie details.');
      } finally {
        setLoading(false);
      }
    };

    loadDetails();
  }, [id]);

  const availableDates = useMemo(() => {
    const unique = new Set(shows.map((s) => new Date(s.showDate).toISOString().slice(0, 10)));
    return Array.from(unique).sort();
  }, [shows]);

  const availableCities = useMemo(() => {
    const unique = new Set(shows.map((s) => s.city));
    return ['All', ...Array.from(unique).sort()];
  }, [shows]);

  const groupedTheaters = useMemo(() => {
    const filtered = shows.filter((s) => {
      const dateStr = new Date(s.showDate).toISOString().slice(0, 10);
      const matchDate = !selectedDate || dateStr === selectedDate;
      const matchCity = selectedCity === 'All' || s.city === selectedCity;
      return matchDate && matchCity;
    });

    const groups = new Map();
    filtered.forEach((show) => {
      const key = `${show.theaterName}__${show.city}`;
      if (!groups.has(key)) {
        groups.set(key, {
          theaterName: show.theaterName,
          city: show.city,
          shows: [],
        });
      }
      groups.get(key).shows.push(show);
    });

    return Array.from(groups.values());
  }, [shows, selectedDate, selectedCity]);

  const handleWatchlist = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    await toggleWatchlist(movie._id);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="h-10 w-10 rounded-full border-4 border-rose-600 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-lg text-rose-400 font-semibold">{error || 'Movie not found.'}</p>
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white">
          <ArrowLeft className="h-4 w-4" />
          Back to Movies
        </Link>
      </div>
    );
  }

  const favorited = isFavorite(movie._id);

  return (
    <div className="pb-16">
      {/* Backdrop Hero */}
      <section className="relative border-b border-slate-800 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={movie.bannerUrl || movie.posterUrl}
            alt={movie.title}
            className="w-full h-full object-cover opacity-25"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/85 to-slate-950/50" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white mb-6 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            All Movies
          </Link>

          <div className="flex flex-col md:flex-row gap-8 items-start">
            <img
              src={movie.posterUrl}
              alt={movie.title}
              className="w-52 sm:w-60 aspect-[2/3] object-cover rounded-2xl border border-slate-700/80 shadow-2xl shrink-0"
            />

            <div className="space-y-4 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 text-sm font-bold">
                  <Star className="h-4 w-4 fill-amber-400" />
                  {Number(movie.rating || 8.0).toFixed(1)} / 10
                </span>
                <span className="px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200">
                  {movie.language}
                </span>
                <span className="inline-flex items-center gap-1 text-sm text-slate-300">
                  <Clock className="h-4 w-4 text-rose-400" />
                  {movie.duration} mins
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold text-white">{movie.title}</h1>

              <div className="flex flex-wrap gap-2">
                {(movie.genre || []).map((g) => (
                  <span
                    key={g}
                    className="text-xs font-medium px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-slate-300"
                  >
                    {g}
                  </span>
                ))}
              </div>

              <p className="text-slate-300 leading-relaxed max-w-3xl">{movie.description}</p>

              {movie.cast?.length > 0 && (
                <div className="flex items-center gap-2 text-sm text-slate-300 pt-1">
                  <Users className="h-4 w-4 text-amber-400 shrink-0" />
                  <span className="text-slate-400">Starring:</span>
                  <span className="font-medium text-white">{movie.cast.join(', ')}</span>
                </div>
              )}

              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleWatchlist}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-all ${
                    favorited
                      ? 'bg-rose-600/20 border-rose-500 text-rose-300'
                      : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-rose-500/50'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${favorited ? 'fill-rose-500 text-rose-500' : ''}`} />
                  {favorited ? 'In Your Watchlist' : 'Add to Watchlist'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Showtimes Selector */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Calendar className="h-5 w-5 text-rose-500" />
            Select Date & Showtime
          </h2>

          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-rose-400" />
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-200 focus:outline-none focus:border-rose-500"
            >
              {availableCities.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Cities' : c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date Pills */}
        {availableDates.length > 0 && (
          <div className="flex items-center gap-3 overflow-x-auto pb-1">
            {availableDates.map((dateStr) => {
              const d = new Date(`${dateStr}T00:00:00Z`);
              const active = selectedDate === dateStr;
              return (
                <button
                  key={dateStr}
                  type="button"
                  onClick={() => setSelectedDate(dateStr)}
                  className={`px-4 py-2.5 rounded-xl border text-left shrink-0 transition-all ${
                    active
                      ? 'bg-rose-600 border-rose-500 text-white shadow-lg shadow-rose-600/25'
                      : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <p className="text-[11px] uppercase tracking-wider opacity-80">
                    {d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })}
                  </p>
                  <p className="text-sm font-bold">
                    {d.toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      timeZone: 'UTC',
                    })}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {/* Grouped Theaters */}
        {groupedTheaters.length === 0 ? (
          <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-10 text-center">
            <p className="text-slate-300 font-medium">
              No showtimes scheduled for this selection yet.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {groupedTheaters.map((group) => (
              <div
                key={`${group.theaterName}-${group.city}`}
                className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div>
                  <h3 className="text-lg font-bold text-white">{group.theaterName}</h3>
                  <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                    <MapPin className="h-3.5 w-3.5 text-rose-400" />
                    {group.city}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3">
                  {group.shows.map((show) => (
                    <Link
                      key={show._id}
                      to={`/shows/${show._id}/seats`}
                      className="group px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 hover:border-rose-500 hover:bg-rose-600/10 transition-all text-center min-w-[110px]"
                    >
                      <p className="text-sm font-bold text-emerald-400 group-hover:text-rose-300">
                        {show.showTime}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        {show.screenName} • ₹{show.ticketPrice}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default MovieDetails;
