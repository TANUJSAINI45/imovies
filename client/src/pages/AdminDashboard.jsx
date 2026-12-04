import { useEffect, useState } from 'react';
import {
  CalendarPlus,
  DollarSign,
  Film,
  PlusCircle,
  Search,
  Ticket,
  Trash2,
  Tv,
} from 'lucide-react';
import api from '../api/axios';

const initialMovieForm = {
  title: '',
  description: '',
  genre: 'Action, Sci-Fi',
  language: 'English',
  duration: 130,
  rating: 8.4,
  cast: '',
  posterUrl:
    'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=600&q=80',
  bannerUrl:
    'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1400&q=80',
  releaseDate: new Date().toISOString().slice(0, 10),
  featured: false,
};

const initialShowForm = {
  movieId: '',
  theaterName: 'PVR Luxe Phoenix',
  city: 'Mumbai',
  screenName: 'IMAX Screen 1',
  showDate: new Date().toISOString().slice(0, 10),
  showTime: '19:30',
  ticketPrice: 300,
  totalSeats: 80,
};

const AdminDashboard = () => {
  const [tab, setTab] = useState('movies');
  const [stats, setStats] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [movies, setMovies] = useState([]);
  const [shows, setShows] = useState([]);
  const [movieForm, setMovieForm] = useState(initialMovieForm);
  const [showForm, setShowForm] = useState(initialShowForm);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAdminData = async () => {
    try {
      const [statsRes, moviesRes, showsRes] = await Promise.all([
        api.get('/bookings/admin/stats'),
        api.get('/movies'),
        api.get('/shows'),
      ]);
      setStats(statsRes.data.stats);
      setRecentBookings(statsRes.data.recentBookings || []);
      const fetchedMovies = moviesRes.data.movies || [];
      setMovies(fetchedMovies);
      setShows(showsRes.data.shows || []);
      if (fetchedMovies.length > 0 && !showForm.movieId) {
        setShowForm((prev) => ({ ...prev, movieId: fetchedMovies[0]._id }));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin analytics.');
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleExternalLookup = async () => {
    if (!movieForm.title.trim()) return;
    try {
      setFeedback('');
      const { data } = await api.get('/movies/external/search', {
        params: { query: movieForm.title },
      });
      if (data.result) {
        const r = data.result;
        setMovieForm((prev) => ({
          ...prev,
          title: r.title || prev.title,
          description: r.description || prev.description,
          rating: r.rating || prev.rating,
          posterUrl: r.posterUrl || prev.posterUrl,
          bannerUrl: r.bannerUrl || prev.bannerUrl,
          releaseDate: r.releaseDate || prev.releaseDate,
          genre: Array.isArray(r.genre) ? r.genre.join(', ') : prev.genre,
          language: r.language || prev.language,
          duration: r.duration || prev.duration,
        }));
        setFeedback(data.message);
      } else {
        setFeedback(data.message);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'External lookup failed.');
    }
  };

  const handleCreateMovie = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError('');
      setFeedback('');
      await api.post('/movies', movieForm);
      setMovieForm(initialMovieForm);
      setFeedback('Movie added successfully!');
      await loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create movie.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteMovie = async (id) => {
    try {
      await api.delete(`/movies/${id}`);
      setFeedback('Movie deleted.');
      await loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || 'Delete failed.');
    }
  };

  const handleCreateShow = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError('');
      setFeedback('');
      const { data } = await api.post('/shows', showForm);
      setFeedback(`Show scheduled and ${data.generatedSeats} seats auto-generated!`);
      await loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not schedule show.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteShow = async (id) => {
    try {
      await api.delete(`/shows/${id}`);
      setFeedback('Show removed.');
      await loadAdminData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not delete show.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-white">Admin Studio & Operations</h1>
        <p className="text-sm text-slate-400 mt-1">
          Manage movies, schedule theater showtimes with auto-generated seat maps, and track revenue.
        </p>
      </div>

      {/* KPI Cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
              Total Revenue
              <DollarSign className="h-4 w-4 text-amber-400" />
            </div>
            <p className="text-2xl font-extrabold text-amber-400 mt-2">₹{stats.totalRevenue}</p>
          </div>
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
              Confirmed Bookings
              <Ticket className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="text-2xl font-extrabold text-white mt-2">
              {stats.confirmedBookings}{' '}
              <span className="text-xs font-normal text-slate-400">
                ({stats.ticketsSold} seats)
              </span>
            </p>
          </div>
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
              Active Movies
              <Film className="h-4 w-4 text-rose-400" />
            </div>
            <p className="text-2xl font-extrabold text-white mt-2">{stats.totalMovies}</p>
          </div>
          <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-semibold uppercase">
              Scheduled Shows
              <Tv className="h-4 w-4 text-sky-400" />
            </div>
            <p className="text-2xl font-extrabold text-white mt-2">{stats.totalShows}</p>
          </div>
        </div>
      )}

      {/* Alerts */}
      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm">
          {feedback}
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
          {error}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        {[
          { id: 'movies', label: 'Manage Movies' },
          { id: 'shows', label: 'Schedule Shows' },
          { id: 'bookings', label: 'Recent Bookings' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              tab === t.id
                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Movies Tab */}
      {tab === 'movies' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          <form
            onSubmit={handleCreateMovie}
            className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4 h-fit"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <PlusCircle className="h-5 w-5 text-rose-500" />
                Add New Movie
              </h2>
              <button
                type="button"
                onClick={handleExternalLookup}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-amber-300 border border-slate-700"
              >
                <Search className="h-3 w-3" />
                Auto-Fill API
              </button>
            </div>

            <input
              type="text"
              required
              placeholder="Movie Title"
              value={movieForm.title}
              onChange={(e) => setMovieForm({ ...movieForm, title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            />

            <textarea
              required
              rows={3}
              placeholder="Synopsis / Description"
              value={movieForm.description}
              onChange={(e) => setMovieForm({ ...movieForm, description: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            />

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Genres (comma separated)"
                value={movieForm.genre}
                onChange={(e) => setMovieForm({ ...movieForm, genre: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
              <input
                type="text"
                required
                placeholder="Language"
                value={movieForm.language}
                onChange={(e) => setMovieForm({ ...movieForm, language: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <input
                type="number"
                required
                min={1}
                placeholder="Mins"
                value={movieForm.duration}
                onChange={(e) => setMovieForm({ ...movieForm, duration: Number(e.target.value) })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
              <input
                type="number"
                step="0.1"
                min={0}
                max={10}
                placeholder="Rating"
                value={movieForm.rating}
                onChange={(e) => setMovieForm({ ...movieForm, rating: Number(e.target.value) })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
              <input
                type="date"
                required
                value={movieForm.releaseDate}
                onChange={(e) => setMovieForm({ ...movieForm, releaseDate: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white"
              />
            </div>

            <input
              type="text"
              placeholder="Cast (comma separated)"
              value={movieForm.cast}
              onChange={(e) => setMovieForm({ ...movieForm, cast: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            />

            <input
              type="url"
              required
              placeholder="Poster URL"
              value={movieForm.posterUrl}
              onChange={(e) => setMovieForm({ ...movieForm, posterUrl: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            />

            <input
              type="url"
              required
              placeholder="Banner URL"
              value={movieForm.bannerUrl}
              onChange={(e) => setMovieForm({ ...movieForm, bannerUrl: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            />

            <label className="flex items-center gap-2 text-sm text-slate-300">
              <input
                type="checkbox"
                checked={movieForm.featured}
                onChange={(e) => setMovieForm({ ...movieForm, featured: e.target.checked })}
                className="rounded border-slate-700 bg-slate-950 text-rose-600"
              />
              Feature on Home Hero Banner
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm transition-colors disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Publish Movie'}
            </button>
          </form>

          <div className="lg:col-span-3 space-y-3">
            {movies.map((m) => (
              <div
                key={m._id}
                className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={m.posterUrl}
                    alt={m.title}
                    className="h-16 w-12 object-cover rounded-lg border border-slate-700"
                  />
                  <div>
                    <h3 className="font-bold text-white">{m.title}</h3>
                    <p className="text-xs text-slate-400">
                      {m.language} • {m.duration}m • ★ {m.rating} • {(m.genre || []).join(', ')}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteMovie(m._id)}
                  className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/30"
                  aria-label={`Delete ${m.title}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Shows Tab */}
      {tab === 'shows' && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          <form
            onSubmit={handleCreateShow}
            className="lg:col-span-2 rounded-2xl bg-slate-900 border border-slate-800 p-6 space-y-4 h-fit"
          >
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <CalendarPlus className="h-5 w-5 text-rose-500" />
              Schedule Show (Auto-Seats)
            </h2>

            <select
              required
              value={showForm.movieId}
              onChange={(e) => setShowForm({ ...showForm, movieId: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            >
              <option value="">Select Movie</option>
              {movies.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.title} ({m.language})
                </option>
              ))}
            </select>

            <input
              type="text"
              required
              placeholder="Theater Name"
              value={showForm.theaterName}
              onChange={(e) => setShowForm({ ...showForm, theaterName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
            />

            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="City"
                value={showForm.city}
                onChange={(e) => setShowForm({ ...showForm, city: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
              <input
                type="text"
                required
                placeholder="Screen Name"
                value={showForm.screenName}
                onChange={(e) => setShowForm({ ...showForm, screenName: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input
                type="date"
                required
                value={showForm.showDate}
                onChange={(e) => setShowForm({ ...showForm, showDate: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
              <input
                type="text"
                required
                placeholder="Showtime (e.g. 19:30)"
                value={showForm.showTime}
                onChange={(e) => setShowForm({ ...showForm, showTime: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-400">Base Price (₹)</label>
                <input
                  type="number"
                  required
                  min={50}
                  value={showForm.ticketPrice}
                  onChange={(e) => setShowForm({ ...showForm, ticketPrice: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400">Total Seats (10-200)</label>
                <input
                  type="number"
                  required
                  min={10}
                  max={200}
                  step={10}
                  value={showForm.totalSeats}
                  onChange={(e) => setShowForm({ ...showForm, totalSeats: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm transition-colors disabled:opacity-50"
            >
              {submitting ? 'Generating Seat Map...' : 'Create Show & Generate Seats'}
            </button>
          </form>

          <div className="lg:col-span-3 space-y-3 max-h-[600px] overflow-y-auto pr-1">
            {shows.map((s) => (
              <div
                key={s._id}
                className="rounded-xl bg-slate-900 border border-slate-800 p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <h3 className="font-bold text-white">{s.movieId?.title || 'Movie'}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {s.theaterName} ({s.screenName}) • {s.city}
                  </p>
                  <p className="text-xs text-amber-400 mt-1 font-medium">
                    {new Date(s.showDate).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      timeZone: 'UTC',
                    })}{' '}
                    • {s.showTime} • Base ₹{s.ticketPrice} • {s.totalSeats} seats
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteShow(s._id)}
                  className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Bookings Tab */}
      {tab === 'bookings' && (
        <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-950 text-xs uppercase text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Customer</th>
                <th className="px-5 py-3.5">Movie & Theater</th>
                <th className="px-5 py-3.5">Seats</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {recentBookings.map((b) => (
                <tr key={b._id} className="hover:bg-slate-800/40">
                  <td className="px-5 py-3.5 font-mono text-xs text-white">{b.bookingCode}</td>
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-white">{b.userId?.name}</p>
                    <p className="text-xs text-slate-400">{b.userId?.email}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="text-white">{b.showId?.movieId?.title || '—'}</p>
                    <p className="text-xs text-slate-400">
                      {b.showId?.theaterName} • {b.showId?.showTime}
                    </p>
                  </td>
                  <td className="px-5 py-3.5 text-slate-300">{b.seats?.join(', ')}</td>
                  <td className="px-5 py-3.5 font-bold text-amber-400">₹{b.totalAmount}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`text-xs font-semibold uppercase px-2.5 py-0.5 rounded-full ${
                        b.status === 'confirmed'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : b.status === 'cancelled'
                          ? 'bg-rose-500/15 text-rose-400'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {b.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
