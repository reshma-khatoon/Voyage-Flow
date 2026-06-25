# VoyageFlow Backend

Backend scaffold for the VoyageFlow travel platform.

## Features

- Node.js + Express
- MongoDB with Mongoose
- JWT authentication
- Secure password hashing with bcrypt
- Role-based authorization middleware
- Email verification and password reset flow
- API error handling middleware
- Rate limiting and security middleware

## Setup

1. Copy `.env.example` to `.env`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env` and set values for:
   - `MONGODB_URI`
   - `JWT_SECRET`
   - `EMAIL_SERVICE`
   - `EMAIL_USER`
   - `EMAIL_PASS`
   - `EMAIL_FROM`

   If you do not have MongoDB Atlas, the backend will also try `mongodb://127.0.0.1:27017/voyageflow`.

4. Start the server:
   ```bash
   npm run dev
   ```

## API Endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/verify-email`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `POST /api/auth/logout`
- `GET /api/users/me`
- `PUT /api/users/profile`
- `GET /api/users/dashboard`
- `GET /api/search`
- `GET /api/destinations`
- `GET /api/destinations/:id`
- `POST /api/destinations` (admin)
- `PUT /api/destinations/:id` (admin)
- `DELETE /api/destinations/:id` (admin)
- `GET /api/hotels`
- `GET /api/hotels/:id`
- `POST /api/hotels` (admin)
- `PUT /api/hotels/:id` (admin)
- `DELETE /api/hotels/:id` (admin)
- `GET /api/restaurants`
- `GET /api/restaurants/:id`
- `POST /api/restaurants` (admin)
- `PUT /api/restaurants/:id` (admin)
- `DELETE /api/restaurants/:id` (admin)
- `GET /api/activities`
- `GET /api/activities/:id`
- `POST /api/activities` (admin)
- `PUT /api/activities/:id` (admin)
- `DELETE /api/activities/:id` (admin)
- `POST /api/bookings`
- `GET /api/bookings`
- `GET /api/bookings/:id`
- `PUT /api/bookings/:id/cancel`
- `GET /api/bookings/admin/all` (admin)
