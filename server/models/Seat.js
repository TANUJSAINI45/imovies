import mongoose from 'mongoose';

const seatSchema = new mongoose.Schema(
  {
    showId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Show',
      required: [true, 'Show ID is required'],
      index: true,
    },
    row: {
      type: String,
      required: [true, 'Row label is required'],
      trim: true,
      uppercase: true,
    },
    number: {
      type: Number,
      required: [true, 'Seat number is required'],
      min: 1,
    },
    seatLabel: {
      type: String,
      required: [true, 'Seat label is required'],
      trim: true,
      uppercase: true,
    },
    type: {
      type: String,
      enum: ['regular', 'premium', 'vip'],
      default: 'regular',
    },
    price: {
      type: Number,
      required: [true, 'Seat price is required'],
      min: 0,
    },
    status: {
      type: String,
      enum: ['available', 'locked', 'booked'],
      default: 'available',
      index: true,
    },
    lockedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    lockExpiresAt: {
      type: Date,
      default: null,
      index: true,
    },
  },
  { timestamps: true }
);

seatSchema.index({ showId: 1, seatLabel: 1 }, { unique: true });
seatSchema.index({ status: 1, lockExpiresAt: 1 });

const Seat = mongoose.model('Seat', seatSchema);
export default Seat;
