# 🍽 FoodieRewards — End-to-End System

A full-stack restaurant ordering platform with reviews and loyalty rewards.

## System Architecture

```
foodie-rewards/
├── docker-compose.yml       ← Dev: PostgreSQL + pgAdmin + API in Docker
├── docker-compose.prod.yml  ← Production Docker stack
├── backend/                 ← Node.js + Express + Prisma API
│   ├── Dockerfile           ← Dev image (nodemon hot-reload)
│   ├── Dockerfile.prod      ← Production image (multi-stage)
│   ├── prisma/schema.prisma ← Full DB schema
│   └── src/                 ← Routes, middleware, utils
├── customer-app/            ← React SPA (mobile-first)
└── admin-app/               ← React + Vite admin dashboard
```

## Tech Stack

| Layer        | Technology                        |
|--------------|-----------------------------------|
| Database     | PostgreSQL 16 (Docker)            |
| ORM          | Prisma                            |
| Backend API  | Node.js 20, Express               |
| Auth         | JWT (access + refresh tokens)     |
| Customer App | React 18, React Router            |
| Admin App    | React 18, Vite, Recharts          |
| Dev DB UI    | pgAdmin 4 (Docker)                |

---

## 🚀 Quickstart (Docker — recommended)

> **Requirements:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.

### 1. Start everything with one command

```bash
cd foodie-rewards
docker compose up --build
```

This will:
- Pull PostgreSQL 16 + pgAdmin images
- Build the API image
- Run Prisma migrations automatically
- Seed the database with sample restaurants, dishes, and users
- Start the API on port 4000

### 2. Start the frontend apps (separate terminals)

```bash
# Admin dashboard
cd admin-app
npm install
npm run dev
# → http://localhost:5173

# Customer app
cd customer-app
npm install
npm start
# → http://localhost:3000
```

### 3. Open the apps

| App             | URL                     | Credentials                          |
|-----------------|-------------------------|--------------------------------------|
| Customer App    | http://localhost:3000   | demo@foodie.in / 123456              |
| Admin Dashboard | http://localhost:5173   | admin@foodierewards.in / admin123    |
| API             | http://localhost:4000   | —                                    |
| pgAdmin         | http://localhost:5050   | admin@foodie.local / admin123        |

---

## Docker Commands

```bash
# Start all services (detached)
docker compose up -d --build

# View API logs live
docker compose logs -f api

# View all container statuses
docker compose ps

# Stop everything
docker compose down

# Stop AND delete database data (full reset)
docker compose down -v

# Re-seed the database
docker compose exec api node prisma/seed.js

# Open Prisma Studio (visual DB browser)
docker compose exec api npx prisma studio
# → http://localhost:5555

# Run a migration after schema changes
docker compose exec api npx prisma migrate dev --name your_migration_name
```

---

## pgAdmin Setup

1. Open http://localhost:5050
2. Login: `admin@foodie.local` / `admin123`
3. Right-click **Servers** → **Register** → **Server**:
   - **Host**: `postgres`
   - **Port**: `5432`
   - **Database**: `foodie_rewards`
   - **Username**: `foodie_user`
   - **Password**: `foodie_pass`

---

## Running Backend Without Docker (DB still in Docker)

```bash
# Start only the database
docker compose up postgres -d

# Run API locally
cd backend
npm install
npm run dev   # uses backend/.env pointing to localhost:5432
```

---

## Production Deployment

```bash
cp .env.example .env   # fill in strong secrets
docker compose -f docker-compose.prod.yml --env-file .env up -d --build
```

---

## API Reference

### Auth
| Method | Endpoint                | Description          |
|--------|-------------------------|----------------------|
| POST   | `/api/auth/register`    | Register new user    |
| POST   | `/api/auth/login`       | User login → JWT     |
| POST   | `/api/auth/admin/login` | Admin login → JWT    |
| POST   | `/api/auth/refresh`     | Refresh access token |
| GET    | `/api/auth/me`          | Current user info    |

### Restaurants
| Method | Endpoint                                | Description               |
|--------|-----------------------------------------|---------------------------|
| GET    | `/api/restaurants`                      | List open restaurants     |
| GET    | `/api/restaurants/:id`                  | Detail + menu + reviews   |
| GET    | `/api/restaurants/:id/rewards-summary`  | User's points here        |

### Orders (Auth required)
| Method | Endpoint          | Description     |
|--------|-------------------|-----------------|
| POST   | `/api/orders`     | Place new order |
| GET    | `/api/orders`     | My orders       |
| GET    | `/api/orders/:id` | Order detail    |

### Reviews (Auth required)
| Method | Endpoint                    | Description            |
|--------|-----------------------------|------------------------|
| POST   | `/api/reviews`              | Submit reviews (batch) |
| GET    | `/api/reviews/dish/:dishId` | Reviews for a dish     |

### Rewards (Auth required)
| Method | Endpoint              | Description       |
|--------|-----------------------|-------------------|
| GET    | `/api/rewards/my`     | My points summary |
| POST   | `/api/rewards/redeem` | Redeem a reward   |

### Admin (Admin JWT required)
| Method       | Endpoint                                   | Description            |
|--------------|--------------------------------------------|------------------------|
| GET          | `/api/admin/dashboard`                     | Stats + charts         |
| GET/POST     | `/api/admin/restaurants`                   | List/create            |
| GET/POST     | `/api/admin/restaurants/:id/dishes`        | List/create dishes     |
| PATCH/DELETE | `/api/admin/dishes/:id`                    | Edit/delete dish       |
| GET/POST     | `/api/admin/restaurants/:id/redeem-items`  | Manage rewards         |
| PATCH/DELETE | `/api/admin/redeem-items/:id`              | Edit/delete reward     |
| GET          | `/api/admin/orders`                        | All orders (paginated) |
| GET          | `/api/admin/reviews`                       | All reviews (paginated)|
| GET          | `/api/admin/customers`                     | All customers          |
