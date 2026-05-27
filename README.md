# Full Stack Application Deployment Pipeline

### LOVELY PROFESSIONAL UNIVERSITY, PUNJAB
**Department of Computer Science and Engineering**  
**Bachelor of Technology – 3rd Year Project Report Showcase**  
**Academic Year of 2026**

---

## 👨‍💻 Academic Details
* **Project Title:** Full Stack Application Deployment Pipeline using Docker, GitHub Actions CI/CD, React.js, Node.js, Nginx, and PostgreSQL
* **Student Name:** Aishwarya Arya
* **Registration No:** 12310950
* **Supervisor / Guide:** Raj Mohan Singh

---

## 📝 Abstract
This project presents the design, implementation, and automated deployment of a production-ready Full Stack Web Application using modern DevOps and containerisation practices. The application consists of a **React.js single-page frontend**, a **Node.js and Express.js RESTful backend API**, and a **PostgreSQL relational database** — all containerised using Docker and coordinated using Docker Compose for multi-service orchestration. 

A fully automated Continuous Integration and Continuous Deployment pipeline is established using **GitHub Actions**. The CI pipeline executes ESLint code quality checks, Jest-based unit and integration tests, and Playwright end-to-end browser tests on every push and pull request. Upon successful completion of all tests on the main branch, the CD pipeline builds Docker images, pushes them to the GitHub Container Registry (GHCR), and deploys the updated stack to the production server via SSH-based Docker Compose orchestration with zero-downtime rolling restarts.

---

## 🛠️ Technology Stack
* **Frontend:** React.js (v18.x) SPA, Vite, Glassmorphic Styling, Lucide Icons
* **Backend:** Node.js (v20 LTS), Express.js (v4.x)
* **Database:** PostgreSQL (v16.x) Relational Data Store
* **Reverse Proxy:** Nginx (v1.25)
* **Orchestration:** Docker (v25.x), Docker Compose (v2.x)
* **CI/CD Platform:** GitHub Actions
* **Testing:** Jest + Supertest (API), Playwright (Headless E2E Browser Automation)

---

## 📁 Repository Structure
```
devops_project/
├── .github/
│   └── workflows/
│       ├── ci.yml               # GitHub Actions CI pipeline (Lint, Jest tests, Playwright E2E)
│       └── cd.yml               # GitHub Actions CD pipeline (Docker Build & Push, SSH Deploy)
├── backend/
│   ├── src/
│   │   ├── config/db.js         # PostgreSQL connection pool & automatic seeding
│   │   ├── controllers/         # Authentication & Deployment Controllers
│   │   ├── middleware/          # JWT Guard, RBAC Roles, body Validators, Error Handlers
│   │   ├── routes/              # Auth & Deployment router mappings
│   │   ├── utils/               # Bcrypt password hashing & JWT generation utilities
│   │   ├── app.js               # Express application configurations & Health Endpoint
│   │   └── index.js             # API entrypoint, boots database & listener
│   ├── tests/
│   │   ├── unit/                # Hashing, JWT, and middleware isolation unit tests
│   │   └── integration/         # REST API Supertest integration tests
│   ├── Dockerfile               # Multi-stage Dockerfile (built on node:alpine)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/          # Reusable GlassCards, Sidebar, Navbar, and Modals
│   │   ├── pages/               # Dashboard stats, Deployments CRUD, Live System Logs
│   │   ├── App.jsx              # Main React state container & server-health poller
│   │   ├── index.css            # Cybernetic Glassmorphic style sheet and animations
│   │   └── main.jsx
│   ├── nginx.conf               # Frontend Nginx host rules and SPA routes
│   ├── index.html               # Main index.html templates
│   ├── vite.config.js           # Dev proxy server redirection configurations
│   ├── Dockerfile               # Multi-stage build (Node 20 compile -> Nginx serve)
│   └── package.json
├── nginx/
│   ├── nginx.conf               # Master Reverse Proxy routing rules (routing /api -> backend)
│   └── Dockerfile               # Custom Nginx ingress image definition
├── docker-compose.yml           # Core local service orchestrator configuration
└── README.md                    # Academic Project Manual
```

---

## 🚀 Quick Start (Local Setup)

Reproduce the entire production stack locally on your computer with a single command!

### Prerequisites
* [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed on Windows, macOS, or Linux.
* Git.

### Setup Steps
1. Clone the repository to your workspace.
2. Open a terminal in the root folder.
3. Boot the complete multi-container stack:
   ```bash
   docker compose up --build -d
   ```
4. Access the different endpoints:
   * **React Dashboard Interface:** [http://localhost](http://localhost)
   * **Express REST API Documentation:** [http://localhost/api](http://localhost/api)
   * **System Health Endpoint:** [http://localhost/health](http://localhost/health)
   * **PostgreSQL direct connection:** `localhost:5432` (User/Password: `postgres` / `postgres`)

### Default Admin Login (Seeded Automatically)
* **Email:** `admin@devops.lpu.in`
* **Password:** `admin123`

---

## 🧪 Running the Test Suite (Local CLI)

### Backend Tests
Execute unit and API integration test suites on the CLI:
1. Open a terminal in `./backend`.
2. Install testing packages:
   ```bash
   npm install
   ```
3. Run Jest tests:
   ```bash
   npm test
   ```
4. Run Jest code coverage check:
   ```bash
   npm run test:coverage
   ```

### Frontend E2E browser Tests
Run Playwright end-to-end tests:
1. Open a terminal in `./frontend`.
2. Install packages:
   ```bash
   npm install
   ```
3. Run Playwright:
   ```bash
   npx playwright test
   ```

---

## 🔄 How the CI/CD Pipeline Works

### Continuous Integration (CI)
On every push/pull request to any branch, `.github/workflows/ci.yml` triggers:
1. **Lint Job:** Installs Node dependencies and executes ESLint validations.
2. **Jest Test Job:** Spawns a real **PostgreSQL service container** side-by-side on the GitHub runner, seeds the test database, and runs unit + Supertest integration tests.
3. **E2E Job:** Launches **Playwright** browser runners to test interactive React dashboard flows (simulating 18 unique user scenarios).

### Continuous Deployment (CD)
On pushing a commit to the `main` branch:
1. Builds multi-stage production Docker images for **frontend**, **backend**, and **Nginx proxy**.
2. Publishes and tags the immutable images into the **GitHub Container Registry (GHCR)**.
3. Establishes a secure remote **SSH connection** to the production Linux host.
4. Performs a zero-downtime rolling pull and restart: `docker compose up -d --remove-orphans`.
5. Executes an automated post-deployment shell check against `/health` for up to 60 seconds. If unhealthy, the pipeline triggers an automatic rollback to the previous stable tag!
