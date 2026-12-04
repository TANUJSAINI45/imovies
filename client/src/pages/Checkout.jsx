import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, CreditCard, MapPin, Timer } from 'lucide-react';
import api from '../api/axios';
import PaymentModal from '../components/PaymentModal';
import Ticket from '../components/Ticket';

const Checkout = () => {
  const { bookingId } = useParams();

  const [booking, setBooking] = useState(null);
  const [payment, setPayment] = useState(null);
  const [lockExpiresAt, setLockExpiresAt] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadBooking = async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/bookings/${bookingId}`);
        setBooking(data.booking);
        setPayment(data.payment);
        setLockExpiresAt(data.lockExpiresAt ? new Date(data.lockExpiresAt).getTime() : null);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load booking.');
      } finally {
        setLoading(false);
      }
    };
    loadBooking();
  }, [bookingId]);

  useEffect(() => {
    if (!lockExpiresAt || booking?.status !== 'pending') return undefined;

    const tick = () => {
      setSecondsLeft(Math.max(0, Math.floor((lockExpiresAt - Date.now()) / 1000)));
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [lockExpiresAt, booking?.status]);

  const handlePaymentSuccess = ({ booking: updatedBooking, payment: confirmedPayment }) => {
    setBooking(updatedBooking);
    setPayment(confirmedPayment);
    setModalOpen(false);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="h-10 w-10 rounded-full border-4 border-rose-600 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-rose-400 font-semibold">{error || 'Booking not found.'}</p>
        <Link to="/" className="text-sm text-slate-300 hover:text-white">
          Return Home
        </Link>
      </div>
    );
  }

  const show = booking.showId || {};
  const movie = show.movieId || {};

  if (booking.status === 'confirmed') {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="no-print rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-5 flex items-center gap-3">
          <CheckCircle2 className="h-7 w-7 text-emerald-400 shrink-0" />
          <div>
            <h1 className="text-lg font-extrabold text-white">Booking Confirmed!</h1>
            <p className="text-xs sm:text-sm text-emerald-200/80">
              A confirmation ticket has been issued for {booking.bookingCode}. Show the QR code at
              the entrance.
            </p>
          </div>
        </div>

        <Ticket booking={booking} payment={payment} />

        <div className="no-print flex items-center justify-between pt-2">
          <Link to="/" className="text-sm text-slate-400 hover:text-white">
            Browse More Movies
          </Link>
          <Link
            to="/profile"
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-white"
          >
            View All My Bookings
          </Link>
        </div>
      </div>
    );
  }

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <Link
        to={`/shows/${show._id}/seats`}
        className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Modify Seats
      </Link>

      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-6 sm:p-8 space-y-6 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400">Checkout Summary</p>
            <h1 className="text-2xl font-extrabold text-white mt-0.5">{movie.title}</h1>
            <p className="text-sm text-slate-400 flex items-center gap-1.5 mt-1">
              <MapPin className="h-4 w-4 text-rose-400" />
              {show.theaterName} ({show.screenName}), {show.city}
            </p>
          </div>

          {lockExpiresAt && (
            <div className="px-3.5 py-2 rounded-xl bg-rose-600/15 border border-rose-500/30 flex items-center gap-2 text-xs font-semibold text-rose-300">
              <Timer className="h-4 w-4 text-rose-400" />
              Hold expires in <span className="font-mono text-white font-bold">{mins}:{secs}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-4">
            <p className="text-xs text-slate-400">Booking Code</p>
            <p className="text-base font-mono font-bold text-white mt-1">{booking.bookingCode}</p>
          </div>
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-4">
            <p className="text-xs text-slate-400">Seats ({booking.seats.length})</p>
            <p className="text-base font-bold text-white mt-1">{booking.seats.join(', ')}</p>
          </div>
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-4">
            <p className="text-xs text-slate-400">Amount Due</p>
            <p className="text-xl font-extrabold text-amber-400 mt-0.5">₹{booking.totalAmount}</p>
          </div>
        </div>

        {booking.status === 'cancelled' ? (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
            This booking was cancelled. Please select seats again.
          </div>
        ) : (
          <button
            type="button"
            disabled={lockExpiresAt !== null && secondsLeft === 0}
            onClick={() => setModalOpen(true)}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-bold text-sm shadow-lg shadow-rose-600/30 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <CreditCard className="h-4 w-4" />
            {lockExpiresAt !== null && secondsLeft === 0
              ? 'Seat Lock Expired — Re-select Seats'
              : `Pay ₹${booking.totalAmount} & Confirm Tickets`}
          </button>
        )}
      </div>

      <PaymentModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        booking={booking}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </div>
  );
};

export default Checkout;
