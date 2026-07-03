# Hospital Management System (HMS)

Advanced full-stack Hospital Management System built with React, Node.js, PostgreSQL, Prisma, and Socket.io.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React, Vite, Tailwind CSS, shadcn/ui |
| Backend | Node.js, Express |
| Database | PostgreSQL, Prisma ORM |
| Real-time | Socket.io |
| Auth | JWT with role-based access |

## Project Structure

```
/client          → React frontend
/server          → Express API
/prisma          → Database schema & migrations
/socket          → Socket.io event handlers
```

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+

### Setup

1. **Clone and install dependencies**

```bash
npm install
cd server && npm install
cd ../client && npm install
```

2. **Configure environment**

```bash
cp .env.example .env
# Edit .env with your DATABASE_URL and JWT_SECRET
```

3. **Set up database**

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

4. **Start development servers**

```bash
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api

## Demo Accounts

All demo accounts use password: `password123`

| Role | Email |
|------|-------|
| Admin | admin@hospital.com |
| Doctor | doctor@hospital.com |
| Nurse | nurse@hospital.com |
| Receptionist | reception@hospital.com |
| Patient | patient@hospital.com |

## Phase 1 — Auth & Roles (Complete)

- JWT login/logout
- Role-based dashboard redirect
- Protected routes by role
- Dark/light mode toggle
- Responsive sidebar navigation

## Upcoming Phases

- **Phase 2**: Admin dashboard with charts & alerts
- **Phase 3**: Patient management
- **Phase 4**: Real-time bed management
- **Phase 5**: Billing system
- **Phase 6**: Staff management
- **Phase 7**: Resource management
- **Phase 8**: Nurse calling button
- **Phase 9**: Reports & OPD check-in
- **Phase 10**: AI chatbot

## API Endpoints (Auth)

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/login` | Login | Public |
| POST | `/api/auth/logout` | Logout | Required |
| GET | `/api/auth/me` | Get current user | Required |
| POST | `/api/auth/register` | Register user | Admin only |
| GET | `/api/health` | Health check | Public |

## License

MIT
