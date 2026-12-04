import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, Heart, Star, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FALLBACK_POSTER =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600"><rect width="400" height="600" fill="%23111827"/><text x="50%25" y="50%25" fill="%23e11d48" font-size="28" font-family="sans-serif" text-anchor="middle">iMovies</text></svg>';

const MovieCard = ({ movie }) => {
  const { user, isFavorite, toggleWatchlist } = useAuth();
  const navigate = useNavigate();
  const [toggling, setToggling] = useState(false);

  const favorited = isFavorite(movie._id);

  const handleFavorite = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      navigate('/login');
      return;
    }

    try {
      setToggling(true);
      await toggleWatchlist(movie._id);
    } catch (err) {
      console.error('Watchlist toggle failed:', err);
    } finally {
      setToggling(false);
    }
  };

  return (
    <div className="group relative flex flex-col rounded-2xl overflow-hidden bg-slate-900/90 border border-slate-800/90 hover:border-rose-500/40 transition-all duration-300 hover:-translate-y-1 shadow-xl shadow-black/40">
      <Link to={`/movies/${movie._id}`} className="relative aspect-[2/3] overflow-hidden bg-slate-800">
        <img
          src={movie.posterUrl}
          alt={movie.title}
          onError={(e) => {
            e.currentTarget.src = FALLBACK_POSTER;
          }}
          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent opacity-80" />

        {/* Rating Badge */}
        <div className="absolute top-3 left-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-amber-500/30 text-amber-400 text-xs font-bold">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          {Number(movie.rating || 8.0).toFixed(1)}
        </div>

        {/* Watchlist Heart Button */}
        <button
          onClick={handleFavorite}
          disabled={toggling}
          aria-label={favorited ? 'Remove from watchlist' : 'Add to watchlist'}
          className={`absolute top-3 right-3 h-9 w-9 rounded-full backdrop-blur-md border flex items-center justify-center transition-all ${
            favorited
              ? 'bg-rose-600/90 border-rose-400 text-white shadow-lg shadow-rose-600/30'
              : 'bg-slate-950/75 border-slate-700 text-slate-300 hover:text-rose-400 hover:border-rose-500/50'
          }`}
        >
          <Heart className={`h-4 w-4 ${favorited ? 'fill-white' : ''}`} />
        </button>

        {/* Language & Duration */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-slate-200">
          <span className="px-2 py-0.5 rounded bg-slate-900/90 border border-slate-700 font-medium">
            {movie.language}
          </span>
          <span className="flex items-center gap-1 text-slate-300 font-medium">
            <Clock className="h-3.5 w-3.5 text-rose-400" />
            {movie.duration}m
          </span>
        </div>
      </Link>

      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <Link to={`/movies/${movie._id}`}>
            <h3 className="text-base font-bold text-white group-hover:text-rose-400 transition-colors line-clamp-1">
              {movie.title}
            </h3>
          </Link>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {(movie.genre || []).slice(0, 3).map((g) => (
              <span
                key={g}
                className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800/90 text-slate-300 border border-slate-700/60"
              >
                {g}
              </span>
            ))}
          </div>
        </div>

        <Link
          to={`/movies/${movie._id}`}
          className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-md shadow-rose-600/20"
        >
          <Ticket className="h-4 w-4" />
          Book Tickets
        </Link>
      </div>
    </div>
  );
};

export default MovieCard;
