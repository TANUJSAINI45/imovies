import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, MapPin, Timer, Wifi, WifiOff } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import SeatGrid from '../components/SeatGrid';

const SeatSelection = () => {
  const { id: showId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { socket, connected } = useSocket();

  const [show, setShow] = useState(null);
  const [seats, setSeats] = useState([]);
  const [lockExpiresAt, setLockExpiresAt] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadShow = async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/shows/${showId}`);
        setShow(data.show);
        setSeats(data.seats || []);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load show seats.');
      } finally {
        setLoading(false);
      }
    };
    loadShow();
  }, [showId]);

  // Join Socket.io room for real-time updates
  useEffect(() => {
    if (!socket || !showId) return;

    socket.emit('join_show', showId);

    const handleSnapshot = (payload) => {
      if (payload.showId === showId && Array.isArray(payload.seats)) {
        setSeats(payload.seats);
      }
    };

    const handleSeatUpdated = (payload) => {
      if (payload.showId === showId && Array.isArray(payload.seats)) {
        setSeats(payload.seats);
      }
    };

    socket.on('seats_snapshot', handleSnapshot);
    socket.on('seat_updated', handleSeatUpdated);

    return () => {
      socket.emit('leave_show', showId);
      socket.off('seats_snapshot', handleSnapshot);
      socket.off('seat_updated', handleSeatUpdated);
    };
  }, [socket, showId]);

  // Seats currently locked by the signed-in user
  const myLockedSeats = useMemo(() => {
    if (!user) return [];
    const now = Date.now();
    return seats.filter((seat) => {
      if (seat.status !== 'locked') return false;
      const ownerId =
        typeof seat.lockedBy === 'object' && seat.lockedBy !== null
          ? seat.lockedBy._id || seat.lockedBy
          : seat.lockedBy;
      const active = seat.lockExpiresAt && new Date(seat.lockExpiresAt).getTime() > now;
      return active && ownerId && String(ownerId) === String(user._id);
    });
  }, [seats, user]);

  const selectedLabels = useMemo(() => myLockedSeats.map((s) => s.seatLabel), [myLockedSeats]);
  const totalAmount = useMemo(
    () => myLockedSeats.reduce((sum, s) => sum + s.price, 0),
    [myLockedSeats]
  );

  // Sync expiry timestamp from server seats
  useEffect(() => {
    if (myLockedSeats.length > 0) {
      const latestExpiry = myLockedSeats.reduce((max, s) => {
        const t = new Date(s.lockExpiresAt).getTime();
        return t > max ? t : max;
      }, 0);
      setLockExpiresAt(latestExpiry);
    } else {
      setLockExpiresAt(null);
      setSecondsLeft(0);
    }
  }, [myLockedSeats]);

  // Live 5-minute countdown ticker
  useEffect(() => {
    if (!lockExpiresAt) return undefined;

    const updateTimer = () => {
      const diff = Math.max(0, Math.floor((lockExpiresAt - Date.now()) / 1000));
      setSecondsLeft(diff);
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [lockExpiresAt]);

  const emitLockAction = (eventName, seatLabels) =>
    new Promise((resolve, reject) => {
      if (socket && connected) {
        socket.emit(eventName, { showId, seatLabels }, (response) => {
          if (response?.success) {
            resolve(response);
          } else {
            reject(new Error(response?.message || 'Seat action failed'));
          }
        });
      } else {
        const endpoint = eventName === 'lock_seats' ? 'lock' : 'unlock';
        api
          .post(`/shows/${showId}/${endpoint}`, { seats: seatLabels })
          .then((res) => resolve(res.data))
          .catch((err) => reject(new Error(err.response?.data?.message || 'Seat action failed')));
      }
    });

  const handleToggleSeat = async (seat) => {
    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }

    setError('');
    const isAlreadyMine = selectedLabels.includes(seat.seatLabel);

    try {
      setBusy(true);
      const res = await emitLockAction(
        isAlreadyMine ? 'unlock_seats' : 'lock_seats',
        [seat.seatLabel]
      );
      if (res.seats) {
        setSeats(res.seats);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleProceedCheckout = async () => {
    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (selectedLabels.length === 0) return;

    try {
      setBusy(true);
      setError('');
      const { data } = await api.post('/bookings', {
        showId,
        seats: selectedLabels,
      });
      navigate(`/checkout/${data.booking._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create booking.');
    } finally {
      setBusy(false);
    }
  };

  const formatTimer = (secs) => {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="h-10 w-10 rounded-full border-4 border-rose-600 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!show) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-rose-400 font-semibold">{error || 'Show not found.'}</p>
        <Link to="/" className="text-sm text-slate-300 hover:text-white">
          Return Home
        </Link>
      </div>
    );
  }

  const movie = show.movieId || {};

  return (
    <div className="pb-32">
      {/* Header Bar */}
      <div className="border-b border-slate-800 bg-slate-900/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <Link
              to={`/movies/${movie._id}`}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Showtimes
            </Link>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white">{movie.title}</h1>
            <p className="text-xs sm:text-sm text-slate-400 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-rose-400" />
                {show.theaterName} ({show.screenName}), {show.city}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-amber-400" />
                {new Date(show.showDate).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  timeZone: 'UTC',
                })}{' '}
                • {show.showTime}
              </span>
            </p>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
              connected
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}
          >
            {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {connected ? 'Live Seat Sync Active' : 'Connecting Live Sync...'}
          </div>
        </div>
      </div>

      {/* 5-Minute Countdown Banner */}
      {selectedLabels.length > 0 && secondsLeft > 0 && (
        <div className="bg-gradient-to-r from-rose-600/20 via-amber-500/15 to-rose-600/20 border-b border-rose-500/30">
          <div className="max-w-6xl mx-auto px-4 py-2.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-semibold text-amber-200">
            <Timer className="h-4 w-4 text-rose-400 animate-pulse" />
            Seats locked for you! Complete checkout within{' '}
            <span className="font-mono font-extrabold text-white bg-rose-600 px-2 py-0.5 rounded">
              {formatTimer(secondsLeft)}
            </span>
          </div>
        </div>
      )}

      {/* Main Seat Map */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {error && (
          <div className="max-w-2xl mx-auto p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-300 text-sm text-center">
            {error}
          </div>
        )}

        <SeatGrid
          seats={seats}
          currentUserId={user?._id}
          selectedLabels={selectedLabels}
          onToggleSeat={handleToggleSeat}
          disabled={busy}
        />
      </div>

      {/* Sticky Bottom Checkout Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-800 bg-slate-950/95 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400">Selected Seats</p>
              <p className="text-sm font-bold text-white">
                {selectedLabels.length > 0 ? selectedLabels.join(', ') : 'Tap seats above to lock'}
              </p>
            </div>
            <div className="h-8 w-px bg-slate-800" />
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400">Total</p>
              <p className="text-xl font-extrabold text-amber-400">₹{totalAmount}</p>
            </div>
          </div>

          <button
            type="button"
            disabled={selectedLabels.length === 0 || busy}
            onClick={handleProceedCheckout}
            className="w-full sm:w-auto px-8 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-lg shadow-rose-600/30 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {busy ? 'Reserving...' : `Proceed to Checkout (${selectedLabels.length})`}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SeatSelection;
