# iMovies — Movie Ticket Booking Made Simple

Full-stack **MERN + Socket.io** cinema ticket booking application featuring real-time 5-minute seat locking, multi-gateway simulated checkout, QR-enabled digital tickets, watchlist curation, and an Admin operations studio.

## Tech Stack

- **Frontend (`/client`)**: React 18 (Vite), Tailwind CSS, React Router v6, Axios (JWT interceptors), `socket.io-client`, `lucide-react`, `qrcode.react`
- **Backend (`/server`)**: Node.js, Express.js, Mongoose (MongoDB), Socket.io, JWT, `bcryptjs`, `helmet`, `cors`, `express-rate-limit`, `nodemailer`

## Quick Start

### 1. Prerequisites
- **Node.js** (v18+ LTS) and **npm**
- **MongoDB** running locally on `mongodb://localhost:27017/imovies` (or update `server/.env`)

### 2. Install Dependencies

```bash
cd server
npm install

cd ../client
npm install
```

### 3. Seed Sample Data

From the project root (`imovies/`):

```bash
node server/seed/seed.js
```

Seeded accounts:
- **Admin**: `admin@imovies.com` / `Admin@123`
- **User 1**: `alex@imovies.com` / `User@123`
- **User 2**: `maya@imovies.com` / `User@123`

### 4. Run Both Servers

Terminal 1 (Backend):
```bash
cd server
npm run dev
```

Terminal 2 (Frontend):
```bash
cd client
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend Health Check: `http://localhost:5000/api/health`
