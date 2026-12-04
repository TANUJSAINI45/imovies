import { QRCodeSVG } from 'qrcode.react';
import { Calendar, Clock, MapPin, Printer, Armchair, XCircle } from 'lucide-react';

const Ticket = ({ booking, payment, onCancel, cancelling = false }) => {
  if (!booking) return null;

  const show = booking.showId || {};
  const movie = show.movieId || {};

  const formattedDate = show.showDate
    ? new Date(show.showDate).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'TBA';

  const qrPayload = JSON.stringify({
    code: booking.bookingCode,
    movie: movie.title,
    theater: show.theaterName,
    seats: booking.seats,
    status: booking.status,
  });

  const statusStyles = {
    confirmed: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    cancelled: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
  };

  return (
    <div className="print-ticket relative rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-2xl">
      {/* Top Accent Bar */}
      <div className="h-1.5 w-full bg-gradient-to-r from-rose-600 via-amber-500 to-rose-600" />

      <div className="p-6 flex flex-col md:flex-row gap-6 items-stretch justify-between">
        {/* Left Details */}
        <div className="flex-1 flex flex-col sm:flex-row gap-5">
          {movie.posterUrl && (
            <img
              src={movie.posterUrl}
              alt={movie.title}
              className="w-28 h-40 object-cover rounded-xl border border-slate-700/70 shrink-0"
            />
          )}

          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                  statusStyles[booking.status] || statusStyles.pending
                }`}
              >
                {booking.status}
              </span>
              <span className="text-xs font-mono text-slate-400 bg-slate-950 px-2.5 py-0.5 rounded border border-slate-800">
                {booking.bookingCode}
              </span>
            </div>

            <div>
              <h3 className="text-xl font-extrabold text-white">{movie.title || 'Movie Ticket'}</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {movie.language} {movie.duration ? `• ${movie.duration} mins` : ''}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-slate-300 pt-1">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-rose-400 shrink-0" />
                <span className="truncate">
                  {show.theaterName} ({show.screenName}), {show.city}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-amber-400 shrink-0" />
                <span>{formattedDate}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-rose-400 shrink-0" />
                <span>Showtime: {show.showTime}</span>
              </div>
              <div className="flex items-center gap-2">
                <Armchair className="h-4 w-4 text-amber-400 shrink-0" />
                <span className="font-semibold text-white">
                  Seats: {booking.seats?.join(', ')}
                </span>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80">
              <div>
                <span className="text-xs text-slate-400">Total Paid</span>
                <p className="text-lg font-extrabold text-amber-400">₹{booking.totalAmount}</p>
                {payment?.transactionId && (
                  <p className="text-[11px] text-slate-500 font-mono">
                    {payment.gateway} • {payment.transactionId}
                  </p>
                )}
              </div>

              <div className="no-print flex items-center gap-2">
                {booking.status === 'confirmed' && (
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold border border-slate-700 transition-colors"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print / Save Ticket
                  </button>
                )}

                {onCancel && booking.status !== 'cancelled' && (
                  <button
                    type="button"
                    disabled={cancelling}
                    onClick={() => onCancel(booking._id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600/15 hover:bg-rose-600/25 text-rose-400 text-xs font-semibold border border-rose-500/30 transition-colors disabled:opacity-50"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    {cancelling ? 'Cancelling...' : 'Cancel Booking'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Perforated Divider + QR Code */}
        <div className="md:border-l md:border-dashed md:border-slate-700 md:pl-6 flex flex-col items-center justify-center shrink-0 gap-2 pt-4 md:pt-0 border-t md:border-t-0 border-dashed border-slate-800">
          <div className="p-3 rounded-xl bg-white shadow-inner">
            <QRCodeSVG value={qrPayload} size={112} level="M" />
          </div>
          <p className="text-[11px] font-mono font-bold tracking-wider text-slate-300">
            {booking.bookingCode}
          </p>
          <p className="text-[10px] text-slate-500 text-center">Scan at theater entry</p>
        </div>
      </div>
    </div>
  );
};

export default Ticket;
