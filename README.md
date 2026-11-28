# AssignHub – Student, Group & Assignment Management System

AssignHub is a full-stack web application designed to simplify student group management and assignment tracking.

It provides a platform where students can create groups, add members, access assigned assignments, submit individual work, and confirm group submissions. Administrators can manage students, groups, courses, and assignments while monitoring submission progress through a centralized dashboard.

## Repository

**GitHub:** [AssignHub – GitHub Repository](https://github.com/Gaurav-Rawat28437/AssignHub-Student-Group-Assignment-Management-System)

## Features

### Student Features

- Student registration and login.
- Create and manage groups.
- Add students to groups using their email addresses.
- View group details and members.
- View assigned assignments and OneDrive resource links.
- View individual and group assignments.
- Submit individual assignment work through a submission URL.
- Allow group leaders to confirm group assignment submissions.
- Track assignment submission and completion status.
- View enrolled courses.

### Admin Features

- Dashboard with overall application statistics.
- View registered students.
- View and manage student groups.
- Create and manage courses.
- Enroll students in courses.
- Create and edit individual and group assignments.
- Assign group assignments to all groups or selected groups.
- Associate individual assignments with courses.
- Track assignment submission confirmations.
- View group-wise and student-wise submission progress.
- View individual assignment submission analytics.
- Monitor submitted and pending assignments.

## Technology Stack

### Frontend
- React 19
- Vite
- Tailwind CSS
- Redux Toolkit
- React Router
- Axios
- Lucide React
- React Hot Toast

### Backend
- Node.js
- Express.js
- PostgreSQL
- Prisma ORM
- JWT Authentication
- bcryptjs
- express-rate-limit

### Tools & Development
- Docker and Docker Compose
- Git and GitHub
- VS Code
- Postman

## Project Structure

```text
AssignHub-Student-Group-Assignment-Management-System/
│
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── prisma/
│   ├── routes/
│   ├── scripts/
│   ├── app.js
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
├── docker-compose.yml
└── README.md
```

## Installation and Setup

Follow these steps to run AssignHub locally.

### Prerequisites

Make sure you have installed:

- Node.js and npm
- Docker Desktop
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Gaurav-Rawat28437/AssignHub-Student-Group-Assignment-Management-System.git

cd AssignHub-Student-Group-Assignment-Management-System
```

### 2. Start PostgreSQL Database

Run this command from the project root:

```bash
docker compose up -d
```

This starts the PostgreSQL database using Docker.

### 3. Backend Setup

Navigate to the backend folder:

```bash
cd backend
npm install
```

Create a `.env` file inside the `backend` folder:

```env
DATABASE_URL="postgresql://postgres:YOUR_DB_PASSWORD@localhost:5432/joineazy?schema=public"
JWT_SECRET="your_secure_secret"
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

Replace `YOUR_DB_PASSWORD` with the PostgreSQL password configured in `docker-compose.yml`.

Generate Prisma Client and apply database migrations:

```bash
npx prisma generate
npx prisma migrate deploy
```

Start the backend server:

```bash
npm run dev
```

Backend URL:

```text
http://localhost:5000
```

### 4. Frontend Setup

Open another terminal and navigate to the frontend folder:

```bash
cd frontend
npm install
```

Create a `.env` file inside the `frontend` folder:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend development server:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

### 5. Open the Application

Make sure Docker, the backend server, and the frontend server are running.

Open the following URL in your browser:

```text
http://localhost:5173
```

## API Documentation

Base URL:

```text
http://localhost:5000/api
```

### 1. Authentication APIs

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/auth/register` | Register a new student | Public |
| POST | `/auth/login` | Login to an account | Public |
| POST | `/auth/logout` | Logout from an account | Public |
| GET | `/users/profile` | Get logged-in user profile | Authenticated |

### 2. Student Management APIs

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/users/students` | Get registered students | Admin |

### 3. Group Management APIs

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/groups` | Create a new group | Authenticated |
| GET | `/groups/my-groups` | Get user's groups | Authenticated |
| GET | `/groups/:groupId` | Get group details and members | Authenticated |
| POST | `/groups/:groupId/members` | Add a student using email | Group creator |
| DELETE | `/groups/:groupId` | Delete a group | Group creator |
| GET | `/groups/all` | Get all groups | Admin |

### 4. Course Management APIs

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/courses` | Create a new course | Admin |
| GET | `/courses` | Get courses managed by admin | Admin |
| POST | `/courses/:courseId/enroll` | Enroll a student in a course | Student |
| GET | `/courses/my-courses` | Get enrolled courses | Authenticated |

### 5. Assignment Management APIs

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | `/assignments` | Create a new assignment | Admin |
| GET | `/assignments` | Get all assignments | Admin |
| PUT | `/assignments/:id` | Update an assignment | Admin |
| GET | `/assignments/my-assignments` | Get available assignments | Authenticated |
| POST | `/assignments/:id/confirm` | Confirm group assignment submission | Group leader |
| POST | `/assignments/:id/submit` | Submit individual assignment work | Authenticated |
| GET | `/assignments/:id/progress` | Get assignment submission progress | Admin |

### 6. Analytics APIs

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | `/analytics` | Get dashboard statistics | Admin |
| GET | `/analytics/assignments/:id/individual-analytics` | Get individual assignment submission analytics | Admin (assignment creator) |

## Authentication and Authorization

AssignHub uses JWT-based authentication and role-based authorization to protect application resources.

- **JWT Authentication:** JSON Web Tokens are used to authenticate users.
- **HTTP-only Cookies:** Authentication tokens are stored in HTTP-only cookies.
- **Password Security:** Passwords are hashed using bcryptjs before being stored in the database.
- **Role-Based Access:** The application supports two roles: `STUDENT` and `ADMIN`.
- **Protected Routes:** Authenticated users can access protected API endpoints.
- **Admin Authorization:** Admin-only endpoints require the user to have the `ADMIN` role.
- **Authentication Rate Limiting:** Login and registration endpoints have rate limits to reduce repeated authentication attempts.
- **Credential Handling:** Axios sends cookies with API requests, and Express CORS is configured to allow credentials.
- **Input Validation:** Backend controllers validate incoming data and handle invalid requests with appropriate HTTP responses.

## Database Design

AssignHub uses PostgreSQL as its relational database and Prisma ORM for database operations and schema management.

### Database Models

| Model | Description |
|---|---|
| User | Stores student and admin account information, including name, email, password, and role. |
| Course | Stores course details, course code, description, and professor information. |
| CourseEnrollment | Connects students with courses and tracks enrollment dates. |
| Group | Stores group details, creator information, and group leader information. |
| GroupMember | Manages student membership in groups. |
| Assignment | Stores assignment titles, descriptions, resource links, due dates, submission types, and course associations. |
| AssignmentGroup | Connects group assignments with their assigned groups. |
| Submission | Tracks individual and group assignment submissions, submission URLs, and confirmation status. |

### Database Enums

| Enum | Values | Description |
|---|---|---|
| Role | `STUDENT`, `ADMIN` | Defines user roles. |
| SubmissionType | `INDIVIDUAL`, `GROUP` | Defines assignment submission types. |

### Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Group : creates
    User o|--o{ Group : leads
    User ||--o{ GroupMember : joins
    Group ||--o{ GroupMember : contains

    User ||--o{ Course : teaches
    Course ||--o{ CourseEnrollment : has
    User ||--o{ CourseEnrollment : enrolls

    User ||--o{ Assignment : creates
    Course o|--o{ Assignment : contains

    Assignment ||--o{ AssignmentGroup : assigned
    Group ||--o{ AssignmentGroup : receives

    User ||--o{ Submission : submits
    Assignment ||--o{ Submission : tracks
    Group o|--o{ Submission : contains
```

### Database Relationships

- One user can create multiple groups.
- One user can lead multiple groups, while a group can have an optional leader.
- Students can join multiple groups through `GroupMember`.
- A course belongs to one professor and can have multiple enrolled students.
- Students can enroll in multiple courses through `CourseEnrollment`.
- A course can have multiple assignments.
- An assignment can optionally belong to a course.
- One user can create multiple assignments.
- Group assignments can be assigned to multiple groups through `AssignmentGroup`.
- Submission records connect an assignment with a student and optionally a group.
- Individual submissions can store a submission URL and submission timestamp.
- Group submissions support leader-based confirmation tracking.

### Database Constraints and Optimization

- User email addresses are unique.
- Course codes are unique.
- Each student can enroll in a course only once.
- Each student can join a group only once.
- An assignment can be assigned to a particular group only once.
- Submission records use a composite unique constraint on assignment, group, and student.
- Database indexes are added to frequently queried relationship and filtering fields to improve query performance.

## Application Architecture

AssignHub follows a client-server architecture with a React frontend, Express.js backend, and PostgreSQL database.

### Request Flow

1. The user interacts with the React frontend.
2. Axios sends HTTP requests to the Express.js backend.
3. Express routes direct requests to the appropriate controllers.
4. Authentication middleware validates JWT cookies and checks user permissions.
5. Controllers use Prisma ORM to perform database operations.
6. PostgreSQL stores and retrieves application data.
7. The backend returns responses to the frontend, which updates the user interface.

### Architecture Overview

```mermaid
flowchart TD
    A[User] --> B[React Frontend]
    B --> C[Axios API Requests]
    C --> D[Express.js Backend]
    D --> E[Authentication Middleware]
    E --> F[Controllers]
    F --> G[Prisma ORM]
    G --> H[(PostgreSQL Database)]
    H --> G
    G --> F
    F --> D
    D --> B
```

## Design Decisions

- **React:** Used to build reusable and component-based user interfaces.
- **Express.js:** Used to create REST APIs and handle backend business logic.
- **PostgreSQL:** Chosen as a relational database because the application contains structured data and relationships between users, groups, courses, assignments, and submissions.
- **Prisma ORM:** Simplifies database queries and provides schema-based database management.
- **JWT with HTTP-only Cookies:** Provides authentication while keeping the token inaccessible to frontend JavaScript.
- **Redux Toolkit:** Manages shared frontend state, including user authentication and dashboard data.
- **Docker:** Provides a consistent local PostgreSQL database environment.
- **Express Rate Limiting:** Helps protect authentication endpoints against excessive repeated requests.

## Project Status

AssignHub includes the following implemented functionality:

- Student authentication and profile management.
- Group creation and member management.
- Course creation and student enrollment.
- Group and individual assignment management.
- Assignment allocation to groups and courses.
- Individual assignment URL submissions.
- Group leader-based submission confirmation.
- Admin dashboard and analytics.
- Individual assignment submission analytics.
- Student, group, course, assignment, and submission management.
- Backend validation and authentication rate limiting.
- PostgreSQL database integration using Prisma ORM.
- Docker-based PostgreSQL setup.
- Frontend and backend deployment.

## Future Improvements

- Add automated backend and frontend tests.
- Add notifications for assignment deadlines and submission updates.
- Enhance dashboard reporting and analytics.
- Expand pagination and filtering across large datasets.
- Introduce additional reporting and export functionality.

## Deployment

The AssignHub application is deployed using the following services:

- **Live Application:** https://assign-hub-student-group-assignment.vercel.app/
- **Backend API:** https://assignhub-student-group-assignment.onrender.com/
- **Frontend Hosting:** Vercel
- **Backend Hosting:** Render
- **Database:** Neon PostgreSQL

## Demo Video

[Watch AssignHub Demo](https://drive.google.com/file/d/1dfKe2zGo53XcxYgvkHg0iqZZSDGBRtOH/view?usp=sharing)

## Author

**Gaurav Singh Rawat**

GitHub: [Gaurav-Rawat28437](https://github.com/Gaurav-Rawat28437)

Project Repository: [AssignHub](https://github.com/Gaurav-Rawat28437/AssignHub-Student-Group-Assignment-Management-System)
