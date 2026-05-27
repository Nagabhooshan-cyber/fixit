# FixIt

FixIt is a local service marketplace application with a Node.js/Express backend and a React frontend.

## Project structure

- `backend/` — API server, database models, routes, controllers, and utilities
- `frontend/` — React app for customers, providers, and admin interfaces

## Requirements

- Node.js 18+ (or compatible)
- npm
- MongoDB

## Setup

1. Clone the repository:

```bash
git clone <repo-url>
cd fixit-final-update
```

2. Install backend dependencies:

```bash
cd backend
npm install
```

3. Install frontend dependencies:

```bash
cd ../frontend
npm install
```

## Configuration

Create a `.env` file in `backend/` with values for your environment. Common variables may include:

```env
PORT=5000
MONGO_URI=your-mongodb-connection-string
JWT_SECRET=your-secret-key
FIREBASE_PROJECT_ID=...
FIREBASE_CLIENT_EMAIL=...
FIREBASE_PRIVATE_KEY=...
RAZORPAY_KEY_ID=...
RAZORPAY_KEY_SECRET=...
EMAIL_USER=...
EMAIL_PASS=...
```

If the frontend uses environment variables, create a `frontend/.env` file as needed.

## Run locally

Start the backend server:

```bash
cd backend
npm run dev
```

Start the frontend app:

```bash
cd frontend
npm start
```

The frontend is configured to proxy API requests to `http://localhost:5000`.

## Build for production

```bash
cd frontend
npm run build
```

Then start the backend with:

```bash
cd ../backend
npm start
```

## Notes

- `backend/uploads/` is ignored because it typically holds runtime file uploads
- Add any additional environment variables required by your Firebase, Razorpay, or email setup
