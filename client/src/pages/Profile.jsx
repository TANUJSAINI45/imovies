import { useEffect, useState } from 'react';
import { Heart, Ticket as TicketIcon, User } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Ticket from '../components/Ticket';
import MovieCard from '../components/MovieCard';

const Profile = () => {
  const { user, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState('bookings');
  const [bookings, setBookings] = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);

  const fetchProfileData = async () => {
    try {
      setLoading(true);
      const [bookingsRes, watchlistRes] = await Promise.all([
        api.get('/bookings/my'),
        api.get('/users/watchlist'),
      ]);
      setBookings(bookingsRes.data.bookings || []);
      setWatchlist(watchlistRes.data.favorites || []);
    } catch (err) {
      console.error('Failed to load profile data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, []);

  // Keep watchlist synced when toggled via MovieCard
  useEffect(() => {
    if (Array.isArray(user?.favorites) && user.favorites.length > 0 && typeof user.favorites[0] === 'object') {
      setWatchlist(user.favorites);
    }
  }, [user?.favorites]);

  const handleCancelBooking = async (bookingId) => {
    try {
      setCancellingId(bookingId);
      const { data } = await api.patch(`/bookings/${bookingId}/cancel`);
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? data.booking : b))
      );
      await refreshUser();
    } catch (err) {
      console.error('Cancel booking failed:', err);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* User Banner */}
      <div className="no-print rounded-2xl bg-slate-900/80 border border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-rose-600 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-rose-600/25">
            <User className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white">{user?.name}</h1>
            <p className="text-sm text-slate-400">{user?.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('bookings')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
              activeTab === 'bookings'
                ? 'bg-rose-600 border-rose-500 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <TicketIcon className="h-4 w-4" />
            My Bookings ({bookings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('watchlist')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${
              activeTab === 'watchlist'
                ? 'bg-rose-600 border-rose-500 text-white'
                : 'bg-slate-950 border-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            <Heart className="h-4 w-4" />
            My Watchlist ({watchlist.length})
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="py-16 flex justify-center">
          <div className="h-10 w-10 rounded-full border-4 border-rose-600 border-t-transparent animate-spin" />
        </div>
      ) : activeTab === 'bookings' ? (
        bookings.length === 0 ? (
          <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-12 text-center">
            <p className="text-slate-300 font-medium">You haven’t booked any tickets yet.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {bookings.map((booking) => (
              <Ticket
                key={booking._id}
                booking={booking}
                onCancel={handleCancelBooking}
                cancelling={cancellingId === booking._id}
              />
            ))}
          </div>
        )
      ) : watchlist.length === 0 ? (
        <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-12 text-center">
          <p className="text-slate-300 font-medium">Your watchlist is empty. Tap the heart icon on any movie to save it!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {watchlist.map((movie) => (
            <MovieCard key={movie._id} movie={movie} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Profile;
