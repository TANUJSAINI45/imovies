import { useMemo } from 'react';

const TIER_LABELS = {
  regular: { label: 'Regular', badge: 'text-slate-300 border-slate-700 bg-slate-800/80' },
  premium: { label: 'Premium', badge: 'text-amber-300 border-amber-500/30 bg-amber-500/10' },
  vip: { label: 'VIP Recliner', badge: 'text-rose-300 border-rose-500/30 bg-rose-500/10' },
};

const SeatGrid = ({ seats, currentUserId, selectedLabels, onToggleSeat, disabled = false }) => {
  const rows = useMemo(() => {
    const grouped = new Map();
    seats.forEach((seat) => {
      if (!grouped.has(seat.row)) {
        grouped.set(seat.row, []);
      }
      grouped.get(seat.row).push(seat);
    });

    return Array.from(grouped.entries()).map(([rowName, rowSeats]) => ({
      rowName,
      type: rowSeats[0]?.type || 'regular',
      price: rowSeats[0]?.price || 0,
      seats: [...rowSeats].sort((a, b) => a.number - b.number),
    }));
  }, [seats]);

  const now = Date.now();

  const getSeatVisualState = (seat) => {
    if (seat.status === 'booked') return 'booked';
    if (selectedLabels.includes(seat.seatLabel)) return 'selected_by_me';

    const lockOwner =
      typeof seat.lockedBy === 'object' && seat.lockedBy !== null
        ? seat.lockedBy._id || seat.lockedBy
        : seat.lockedBy;
    const lockActive =
      seat.status === 'locked' &&
      seat.lockExpiresAt &&
      new Date(seat.lockExpiresAt).getTime() > now;

    if (lockActive) {
      if (currentUserId && lockOwner && String(lockOwner) === String(currentUserId)) {
        return 'selected_by_me';
      }
      return 'locked_by_other';
    }

    return 'available';
  };

  return (
    <div className="space-y-8">
      {/* Curved Cinema Screen */}
      <div className="flex flex-col items-center">
        <div className="w-full max-w-2xl px-6">
          <svg viewBox="0 0 600 48" className="w-full h-10 overflow-visible">
            <defs>
              <linearGradient id="screenGlow" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="rgba(225,29,72,0.1)" />
                <stop offset="50%" stopColor="rgba(244,63,94,0.9)" />
                <stop offset="100%" stopColor="rgba(245,158,11,0.1)" />
              </linearGradient>
            </defs>
            <path
              d="M 20 36 Q 300 4 580 36"
              fill="none"
              stroke="url(#screenGlow)"
              strokeWidth="5"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <p className="text-[11px] uppercase tracking-[0.35em] text-slate-400 font-semibold -mt-1">
          Screen This Way
        </p>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-slate-300 bg-slate-900/70 border border-slate-800 rounded-xl py-3 px-4">
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded bg-slate-800 border border-slate-600 inline-block" />
          Available
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded bg-rose-600 border border-rose-400 inline-block shadow-sm shadow-rose-500/50" />
          Selected (Locked by you)
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded bg-amber-500/25 border border-amber-400 inline-block animate-pulse" />
          Locked (Another user)
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded bg-slate-900 border border-slate-800 opacity-45 inline-block" />
          Booked
        </div>
      </div>

      {/* Seat Rows */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[540px] max-w-3xl mx-auto space-y-3">
          {rows.map((rowGroup, idx) => {
            const prevRow = rows[idx - 1];
            const showTierHeader = !prevRow || prevRow.type !== rowGroup.type;
            const tierInfo = TIER_LABELS[rowGroup.type] || TIER_LABELS.regular;

            return (
              <div key={rowGroup.rowName} className="space-y-2">
                {showTierHeader && (
                  <div className="flex items-center justify-between pt-3 pb-1 border-b border-slate-800/80">
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${tierInfo.badge}`}>
                      {tierInfo.label}
                    </span>
                    <span className="text-xs font-semibold text-slate-300">
                      ₹{rowGroup.price} / seat
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-center gap-3">
                  <span className="w-6 text-xs font-bold text-slate-400 text-right">
                    {rowGroup.rowName}
                  </span>

                  <div className="flex items-center gap-2">
                    {rowGroup.seats.map((seat, seatIdx) => {
                      const visualState = getSeatVisualState(seat);
                      const isBlocked =
                        disabled || visualState === 'booked' || visualState === 'locked_by_other';

                      let seatStyle =
                        'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-200 hover:border-rose-400';

                      if (visualState === 'selected_by_me') {
                        seatStyle =
                          'bg-rose-600 hover:bg-rose-500 border-rose-400 text-white shadow-md shadow-rose-600/35 scale-105';
                      } else if (visualState === 'locked_by_other') {
                        seatStyle =
                          'bg-amber-500/20 border-amber-500/60 text-amber-300 cursor-not-allowed animate-pulse';
                      } else if (visualState === 'booked') {
                        seatStyle =
                          'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed opacity-45';
                      }

                      return (
                        <div key={seat._id || seat.seatLabel} className="flex items-center">
                          {seatIdx === 5 && <div className="w-5 sm:w-7" aria-hidden="true" />}
                          <button
                            type="button"
                            disabled={isBlocked}
                            onClick={() => onToggleSeat(seat)}
                            title={`${seat.seatLabel} • ${tierInfo.label} • ₹${seat.price}`}
                            className={`h-9 w-9 sm:h-10 sm:w-10 rounded-lg border text-xs font-semibold transition-all duration-150 flex items-center justify-center ${seatStyle}`}
                          >
                            {seat.number}
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <span className="w-6 text-xs font-bold text-slate-400 text-left">
                    {rowGroup.rowName}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SeatGrid;
