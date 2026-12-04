import mongoose from 'mongoose';

const showSchema = new mongoose.Schema(
  {
    movieId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Movie',
      required: [true, 'Movie ID is required'],
      index: true,
    },
    theaterName: {
      type: String,
      required: [true, 'Theater name is required'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      index: true,
    },
    screenName: {
      type: String,
      required: [true, 'Screen name is required'],
      trim: true,
    },
    showDate: {
      type: Date,
      required: [true, 'Show date is required'],
      index: true,
    },
    showTime: {
      type: String,
      required: [true, 'Show time is required'],
      trim: true,
    },
    ticketPrice: {
      type: Number,
      required: [true, 'Base ticket price is required'],
      min: [1, 'Ticket price must be positive'],
    },
    totalSeats: {
      type: Number,
      required: [true, 'Total seats count is required'],
      min: [10, 'Show must have at least 10 seats'],
      max: [200, 'Show cannot exceed 200 seats'],
      default: 80,
    },
  },
  { timestamps: true }
);

showSchema.index({ movieId: 1, city: 1, showDate: 1 });

const Show = mongoose.model('Show', showSchema);
export default Show;
