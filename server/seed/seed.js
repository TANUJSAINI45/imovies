import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Movie from '../models/Movie.js';
import Show from '../models/Show.js';
import Seat from '../models/Seat.js';
import Booking from '../models/Booking.js';
import Payment from '../models/Payment.js';
import { generateSeatsForShow } from '../services/seatLockService.js';

const daysFromToday = (offsetDays) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d;
};

const MOVIES_DATA = [
  {
    title: 'Solaris Horizon',
    description:
      'When an interstellar relay station goes dark near Jupiter, a veteran mission commander and an AI specialist embark on a high-stakes rescue across deep space.',
    genre: ['Sci-Fi', 'Adventure', 'Thriller'],
    language: 'English',
    duration: 148,
    rating: 8.9,
    cast: ['Elena Vance', 'Marcus Thorne', 'Kenji Sato'],
    posterUrl:
      'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=600&q=80',
    bannerUrl:
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1400&q=80',
    releaseDate: new Date('2026-11-15'),
    featured: true,
  },
  {
    title: 'Crimson Protocol',
    description:
      'A former intelligence operative uncovers a rogue satellite syndicate in Mumbai and has 24 hours to stop a coordinated blackout.',
    genre: ['Action', 'Thriller'],
    language: 'Hindi',
    duration: 136,
    rating: 8.6,
    cast: ['Aarav Kapoor', 'Meera Nair', 'Vikram Dev'],
    posterUrl:
      'https://images.unsplash.com/photo-1509347528160-9a9e33742cdb?auto=format&fit=crop&w=600&q=80',
    bannerUrl:
      'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1400&q=80',
    releaseDate: new Date('2026-11-22'),
    featured: true,
  },
  {
    title: 'Neon Samurai: Kyoto Drift',
    description:
      'In a rain-soaked cyberpunk Kyoto, a disgraced blade-runner protects a young synth prodigy hunted by corporate syndicates.',
    genre: ['Animation', 'Action', 'Sci-Fi'],
    language: 'Japanese',
    duration: 118,
    rating: 9.1,
    cast: ['Haruto Takahashi', 'Yui Aoki', 'Renji Mori'],
    posterUrl:
      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
    bannerUrl:
      'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=1400&q=80',
    releaseDate: new Date('2026-11-08'),
    featured: true,
  },
  {
    title: 'Monsoon Echoes',
    description:
      'Two estranged classical musicians reunite in a coastal town during monsoon season to complete their late mentor’s final symphony.',
    genre: ['Drama', 'Romance'],
    language: 'Tamil',
    duration: 142,
    rating: 8.4,
    cast: ['Karthik Sundar', 'Ananya Rao', 'Prakash Menon'],
    posterUrl:
      'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=600&q=80',
    bannerUrl:
      'https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1400&q=80',
    releaseDate: new Date('2026-10-28'),
    featured: false,
  },
  {
    title: 'The Midnight Heist',
    description:
      'Four washed-up stage magicians team up for one impossible vault illusion in downtown Bengaluru, only to find the vault already empty.',
    genre: ['Comedy', 'Crime', 'Thriller'],
    language: 'English',
    duration: 124,
    rating: 8.1,
    cast: ['Julian Cross', 'Priya Sen', 'Leo Alvarez'],
    posterUrl:
      'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=600&q=80',
    bannerUrl:
      'https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1400&q=80',
    releaseDate: new Date('2026-11-18'),
    featured: false,
  },
  {
    title: 'Echoes of Everest',
    description:
      'Based on true expeditions, a mountaineering rescue squad battles sub-zero whiteouts to bring home stranded climbers above 8,000 meters.',
    genre: ['Drama', 'Adventure'],
    language: 'Hindi',
    duration: 132,
    rating: 8.7,
    cast: ['Rohan Verma', 'Tenzing Sherpa', 'Sanya Mirza'],
    posterUrl:
      'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=600&q=80',
    bannerUrl:
      'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1400&q=80',
    releaseDate: new Date('2026-11-29'),
    featured: false,
  },
  {
    title: 'Starlight Academy',
    description:
      'An imaginative young inventor accidentally activates an ancient star-map and rallies her quirky classmates to save their floating island.',
    genre: ['Animation', 'Comedy', 'Adventure'],
    language: 'English',
    duration: 105,
    rating: 8.3,
    cast: ['Maya Lin', 'Oliver Grant', 'Zoe Bennett'],
    posterUrl:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=600&q=80',
    bannerUrl:
      'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?auto=format&fit=crop&w=1400&q=80',
    releaseDate: new Date('2026-11-02'),
    featured: false,
  },
  {
    title: 'Obsidian Verdict',
    description:
      'A sharp public defender takes on a seemingly open-and-shut cybercrime trial that leads straight to the heart of the city’s surveillance grid.',
    genre: ['Thriller', 'Drama', 'Crime'],
    language: 'English',
    duration: 138,
    rating: 8.5,
    cast: ['Nadia Sterling', 'David Cole', 'Rishi Kapoor'],
    posterUrl:
      'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=600&q=80',
    bannerUrl:
      'https://images.unsplash.com/photo-1524985069026-dd778a71c7b4?auto=format&fit=crop&w=1400&q=80',
    releaseDate: new Date('2026-12-01'),
    featured: false,
  },
];

const THEATERS = [
  { city: 'Mumbai', theaterName: 'PVR Luxe Phoenix', screenName: 'IMAX Laser 1', ticketPrice: 320 },
  { city: 'Mumbai', theaterName: 'INOX Megaplex Malad', screenName: 'Screen 3 Dolby', ticketPrice: 260 },
  { city: 'Bengaluru', theaterName: 'IMAX Orion Mall', screenName: 'IMAX Screen 1', ticketPrice: 350 },
  { city: 'Bengaluru', theaterName: 'Cinepolis Nexus', screenName: 'VIP Lounge 2', ticketPrice: 280 },
  { city: 'Delhi', theaterName: 'PVR Director’s Cut', screenName: 'Audi 2 Atmos', ticketPrice: 340 },
  { city: 'Hyderabad', theaterName: 'AMB Cinemas Gachibowli', screenName: 'Laser Screen 1', ticketPrice: 250 },
];

const SHOW_TIMES = ['10:30', '14:15', '18:00', '21:30'];

const seedDatabase = async () => {
  try {
    await connectDB();

    console.log('[Seed] Clearing existing collections...');
    await Promise.all([
      Payment.deleteMany({}),
      Booking.deleteMany({}),
      Seat.deleteMany({}),
      Show.deleteMany({}),
      Movie.deleteMany({}),
      User.deleteMany({}),
    ]);

    console.log('[Seed] Creating users...');
    const adminUser = await User.create({
      name: 'iMovies Admin',
      email: 'admin@imovies.com',
      password: 'Admin@123',
      role: 'admin',
    });

    const alexUser = await User.create({
      name: 'Alex Rivera',
      email: 'alex@imovies.com',
      password: 'User@123',
      role: 'user',
    });

    await User.create({
      name: 'Maya Patel',
      email: 'maya@imovies.com',
      password: 'User@123',
      role: 'user',
    });

    console.log('[Seed] Creating movies...');
    const createdMovies = await Movie.insertMany(MOVIES_DATA);

    // Add initial favorites to Alex
    alexUser.favorites = [createdMovies[0]._id, createdMovies[2]._id];
    await alexUser.save();

    console.log('[Seed] Scheduling shows & generating seat maps...');
    const createdShows = [];
    for (let mIdx = 0; mIdx < createdMovies.length; mIdx += 1) {
      const movie = createdMovies[mIdx];
      // Each movie gets shows in 3 theaters across 2-3 dates
      const selectedTheaters = [
        THEATERS[mIdx % THEATERS.length],
        THEATERS[(mIdx + 2) % THEATERS.length],
        THEATERS[(mIdx + 4) % THEATERS.length],
      ];

      for (let dOffset = 0; dOffset <= 2; dOffset += 1) {
        const showDate = daysFromToday(dOffset);
        for (const theater of selectedTheaters) {
          const timesForDay = SHOW_TIMES.slice(0, 2 + (dOffset % 2));
          for (const showTime of timesForDay) {
            const show = await Show.create({
              movieId: movie._id,
              theaterName: theater.theaterName,
              city: theater.city,
              screenName: theater.screenName,
              showDate,
              showTime,
              ticketPrice: theater.ticketPrice,
              totalSeats: 80,
            });
            await generateSeatsForShow(show);
            createdShows.push(show);
          }
        }
      }
    }

    // Create one confirmed sample booking for Alex on the first show
    if (createdShows.length > 0) {
      const sampleShow = createdShows[0];
      const sampleSeats = ['D4', 'D5'];
      const seatDocs = await Seat.find({
        showId: sampleShow._id,
        seatLabel: { $in: sampleSeats },
      });
      const totalAmount = seatDocs.reduce((sum, s) => sum + s.price, 0);

      await Seat.updateMany(
        { showId: sampleShow._id, seatLabel: { $in: sampleSeats } },
        { $set: { status: 'booked', lockedBy: null, lockExpiresAt: null } }
      );

      const booking = await Booking.create({
        bookingCode: 'IMV-84920',
        userId: alexUser._id,
        showId: sampleShow._id,
        seats: sampleSeats,
        totalAmount,
        status: 'confirmed',
      });

      await Payment.create({
        bookingId: booking._id,
        userId: alexUser._id,
        amount: totalAmount,
        gateway: 'Razorpay',
        transactionId: 'RZP-SEED84920',
        status: 'success',
      });
    }

    const totalSeatCount = await Seat.countDocuments();
    console.log('\n[Seed] Database seeded successfully!');
    console.log(`  Movies : ${createdMovies.length}`);
    console.log(`  Shows  : ${createdShows.length}`);
    console.log(`  Seats  : ${totalSeatCount}`);
    console.log(`  Admin  : ${adminUser.email} / Admin@123`);
    console.log(`  User 1 : alex@imovies.com / User@123`);
    console.log(`  User 2 : maya@imovies.com / User@123\n`);

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('[Seed] Failed:', error);
    process.exit(1);
  }
};

seedDatabase();
