import { useState } from 'react';
import { CreditCard, Lock, ShieldCheck, Smartphone, X, Zap } from 'lucide-react';
import api from '../api/axios';

const GATEWAYS = [
  {
    id: 'Razorpay',
    label: 'Razorpay',
    subtitle: 'UPI, Cards, NetBanking (Simulated)',
    icon: Smartphone,
  },
  {
    id: 'Stripe',
    label: 'Stripe',
    subtitle: 'Global Credit / Debit Card (Simulated)',
    icon: CreditCard,
  },
  {
    id: 'MockPay',
    label: 'MockPay Instant',
    subtitle: 'One-click Sandbox Test Checkout',
    icon: Zap,
  },
];

const PaymentModal = ({ isOpen, onClose, booking, onPaymentSuccess }) => {
  const [gateway, setGateway] = useState('Razorpay');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !booking) return null;

  const handlePayNow = async () => {
    try {
      setProcessing(true);
      setError('');

      const { data: initData } = await api.post('/payments/initiate', {
        bookingId: booking._id,
        gateway,
      });

      // Brief simulated payment gateway delay
      await new Promise((resolve) => setTimeout(resolve, 650));

      const { data: verifyData } = await api.post('/payments/verify', {
        bookingId: booking._id,
        gateway,
        paymentId: initData.payment?._id,
      });

      onPaymentSuccess(verifyData);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Payment verification failed. Please retry.'
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-rose-600/20 text-rose-400 flex items-center justify-center">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Complete Payment</h3>
              <p className="text-xs text-slate-400">Booking Ref: {booking.bookingCode}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={processing}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider text-slate-400">Seats Selected</p>
              <p className="text-sm font-semibold text-white mt-0.5">
                {booking.seats.join(', ')}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wider text-slate-400">Total Payable</p>
              <p className="text-2xl font-extrabold text-amber-400">₹{booking.totalAmount}</p>
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Select Payment Gateway
            </p>
            {GATEWAYS.map((gw) => {
              const Icon = gw.icon;
              const active = gateway === gw.id;
              return (
                <button
                  key={gw.id}
                  type="button"
                  onClick={() => setGateway(gw.id)}
                  className={`w-full flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
                    active
                      ? 'bg-rose-600/15 border-rose-500 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div
                    className={`h-10 w-10 rounded-lg flex items-center justify-center ${
                      active ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{gw.label}</p>
                    <p className="text-xs text-slate-400">{gw.subtitle}</p>
                  </div>
                  <div
                    className={`h-4 w-4 rounded-full border-2 flex items-center justify-center ${
                      active ? 'border-rose-500' : 'border-slate-600'
                    }`}
                  >
                    {active && <div className="h-2 w-2 rounded-full bg-rose-500" />}
                  </div>
                </button>
              );
            })}
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-rose-300 text-sm">
              {error}
            </div>
          )}

          <button
            type="button"
            disabled={processing}
            onClick={handlePayNow}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 hover:from-rose-500 hover:to-rose-400 text-white font-bold text-sm shadow-lg shadow-rose-600/30 transition-all disabled:opacity-60 flex items-center justify-center gap-2"
          >
            {processing ? (
              <>
                <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Authorizing {gateway}...
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4" />
                Instant Test Pay ₹{booking.totalAmount}
              </>
            )}
          </button>

          <p className="text-center text-[11px] text-slate-500">
            Simulated checkout environment — no real charges are made.
          </p>
        </div>
      </div>
    </div>
  );
};

export default PaymentModal;
