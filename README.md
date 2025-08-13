# Construction Tech Platform API

A Node.js API for connecting homeowners, contractors, and project managers in the construction industry. Built with TypeScript, Express, and PostgreSQL.

## Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Project : creates
    User ||--o{ Bid : submits
    Project ||--o{ Bid : receives
    Project ||--o{ Milestone : contains
    Milestone ||--|| Project : belongs_to
```

## Features

- User authentication with JWT
- Role-based access control (Homeowner, Contractor, Project Manager)
- Project management
- Bid submission and management
- Milestone tracking
- Docker support
- AWS Elastic Beanstalk deployment
- Email notifications
- Logging and error tracking
- Database migrations with Prisma

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Docker (optional)
- AWS CLI (for deployment)

## Local Development

1. Clone the repository:
```bash
git clone <repository-url>
cd construction-tech-api
```

2. Install dependencies:
```bash
npm install
```

3. Create a .env file in the root directory (use .env.example as a template)

4. Start the development server:
```bash
npm run dev
```

## Docker Development

1. Build and start the containers:
```bash
docker-compose up --build
```

The API will be available at http://localhost:3000

## API Documentation

### Authentication Endpoints
- POST /api/auth/register - Register a new user
- POST /api/auth/login - Login user
- GET /api/auth/profile - Get user profile

### Project Endpoints
- POST /api/projects - Create a new project
- GET /api/projects - Get all projects
- GET /api/projects/:id - Get project by ID
- PATCH /api/projects/:id - Update project
- DELETE /api/projects/:id - Delete project

### Bid Endpoints
- POST /api/bids - Create a new bid
- GET /api/bids/project/:projectId - Get all bids for a project
- PATCH /api/bids/:id - Update bid
- POST /api/bids/:id/accept - Accept a bid

### Milestone Endpoints
- POST /api/milestones - Create a new milestone
- GET /api/milestones/project/:projectId - Get all milestones for a project
- PATCH /api/milestones/:id - Update milestone
- DELETE /api/milestones/:id - Delete milestone

## AWS Elastic Beanstalk Deployment

1. Install AWS CLI and configure your credentials:
```bash
aws configure
```

2. Install Elastic Beanstalk CLI:
```bash
pip install awsebcli
```

3. Initialize Elastic Beanstalk (first time only):
```bash
eb init
```

4. Create an environment (first time only):
```bash
eb create construction-tech-api-prod
```

5. Deploy changes:
```bash
eb deploy
```

6. Open the application:
```bash
eb open
```

## Environment Variables

- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment (development/production)
- `DB_HOST` - PostgreSQL host
- `DB_PORT` - PostgreSQL port
- `DB_USERNAME` - PostgreSQL username
- `DB_PASSWORD` - PostgreSQL password
- `DB_NAME` - PostgreSQL database name
- `JWT_SECRET` - JWT signing key
- `JWT_EXPIRATION` - JWT expiration time

## Security

- JWT authentication
- Input validation
- CORS enabled
- Environment variables for sensitive data
- Secure password hashing with bcrypt

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create a new Pull Request
