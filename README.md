# Event Ticket Booking System — Stagepass

Stagepass is an event ticket booking application developed as part of the Incubyte technical assessment. It provides an interactive platform for discovering events, selecting seats, booking tickets, managing bookings, and administering events.

**Current Implementation:**
- Frontend implemented using React and TypeScript.
- Browser localStorage used for data persistence.
- Express backend currently provides a health-check endpoint.
- PostgreSQL integration, backend authentication, and domain APIs are planned but not yet implemented.

## Technology Stack

### Frontend
- React 19
- TypeScript
- Vite
- Tailwind CSS 4
- React Context API
- Lucide React
- Motion
- QRCode

### Backend
- Node.js
- Express.js 4
- CORS
- dotenv

### Testing
- Jest
- Supertest
- TypeScript Compiler (`tsc --noEmit`)

### Data Storage
- Browser localStorage
- Static seed data

## Features Implemented

### 1. User Authentication
- User and Admin registration interfaces.
- Separate User and Admin login interfaces.
- Client-side form validation.
- Simulated Google sign-in flow.

### 2. Event Management
- Event listing and discovery.
- Search events by name, venue, event code, and category.
- Category-based filtering.
- Venue and date filtering.
- Ticket price filtering.
- Event sorting.

### 3. Ticket Booking
- Interactive three-tier seating arrangement:
  - Lower
  - Middle
  - Upper
- Seat selection and availability display.
- Promotional coupon support.
- Payment interface with UPI, card, and net banking options.
- Booking confirmation and receipt generation.

### 4. Booking Management
- Personal booking history.
- Booking status filters.
- Ticket cancellation.
- Seat availability restoration after cancellation.
- QR-code ticket pass generation.

### 5. Admin Dashboard
- Create, edit, and delete events.
- Add seats to existing events.
- View event and booking metrics.

### 6. Backend
- Express.js server setup.
- `GET /api/health` health-check endpoint.
- Centralized 404 handling.
- Centralized error-handling middleware.

## Project Structure

```text
Event-Ticket-Booking-System/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   └── health.test.js
│   └── package.json
├── prompts/
├── public/
├── screenshots/
├── src/
│   ├── assets/
│   ├── components/
│   ├── context/
│   ├── data/
│   ├── types/
│   ├── utils/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Installation and Setup

### Prerequisites
- Node.js
- npm

### 1. Clone the Repository

```bash
git clone https://github.com/KUCHANIMADANKUMAR/Event-Ticket-Booking-System.git
cd Event-Ticket-Booking-System
```

### 2. Install Frontend Dependencies

```bash
npm install
```

### 3. Start the Frontend

```bash
npm run dev
```

- Frontend development server: `http://localhost:3000`

### 4. Start the Backend

Open another terminal and run:

```bash
npm --prefix backend install
npm --prefix backend run dev
```

- Backend server runs on port `5000` by default.

### 5. Run Available Checks

```bash
npm run lint
npm run build
npm --prefix backend test
```

- Install backend dependencies before running backend tests.

## Current Implementation Limitations

The following assessment requirements are yet to be implemented:

### Database Integration
- PostgreSQL database connection.
- Persistent server-side data storage.
- Database schema and relationships.

### Authentication and Authorization
- Backend user registration and login APIs.
- Secure password hashing.
- JWT-based authentication.
- Server-side role-based access control.
- Admin authorization middleware.

### Event Management APIs
- Event creation, retrieval, updating, and deletion APIs.
- Server-side event search and filtering.
- API-based seat management.

### Booking and Cancellation
- Booking and cancellation REST APIs.
- Server-side booking validation.
- Transaction-safe seat availability management.
- Prevention of overbooking and duplicate cancellations.

### Testing and TDD
- Unit and integration tests for authentication.
- Tests for event management and admin authorization.
- Tests for seat availability and booking validation.
- Tests for cancellation and seat restoration.
- Red-Green-Refactor evidence through meaningful test-first development cycles.

The current frontend uses localStorage, and its authentication and payment flows are simulations. It should not be treated as a production-secure booking or payment system.

## Testing and TDD

### Current Test Coverage
- Jest configured for backend testing.
- Supertest used for API testing.
- Health-check endpoint tests.
- 404 error-handling tests.
- Frontend TypeScript checks.

### Frontend Type Checking

```bash
npm run lint
```

### Backend Testing

```bash
npm --prefix backend test
```

### Planned Test Coverage
- User registration and login.
- Event creation, updating, and deletion.
- Admin-only event management.
- Booking quantity validation.
- Seat availability validation.
- Prevention of booking past events.
- Booking cancellation and seat restoration.
- Prevention of duplicate cancellations.


## My AI Usage

AI tools were used as development assistants throughout the project to improve development productivity, explore implementation approaches, review code, and support documentation.

### 1. Google AI Studio (Gemini)
- Assisted with generating the initial application structure and frontend components.
- Helped develop UI layouts, event discovery, booking interfaces, and admin dashboard components.
- Supported initial backend scaffolding and application development.
- Helped refine the user interface through iterative prompts.

### 2. ChatGPT (OpenAI)
- Assisted in understanding and breaking down the Incubyte assessment requirements.
- Helped plan the application architecture and implementation workflow.
- Supported Test-Driven Development practices, including the Red-Green-Refactor cycle.
- Assisted with debugging, code review, and identifying edge cases in registration, login, event management, booking, and cancellation.
- Helped prepare technical documentation and the README.

### 3. Claude (Anthropic) — If Used
- Can be used for reviewing code structure and identifying potential improvements.
- Can assist with evaluating edge cases, code readability, and maintainability.
- Can provide alternative implementation approaches and support refactoring.

### 4. GitHub Copilot — If Used
- Can assist with code completion and repetitive coding tasks.
- Can suggest implementations based on existing project context.
- Can help accelerate development while keeping the developer responsible for reviewing generated code.

### 5. Postman
- Used for testing and validating backend REST API endpoints.
- Helped verify request and response structures, status codes, and error handling.
- Supported manual API testing during backend development.

### 6. Git and GitHub
- Used for source-code management and version control.
- Helped maintain development progress through meaningful commits.
- Supported tracking implementation changes and maintaining project history.

### AI Usage Reflection

AI tools helped accelerate development, explore alternative solutions, and improve productivity. However, AI-generated suggestions were treated as assistance rather than automatically accepted solutions.

I reviewed the generated code, understood the implementation, and validated application behavior through testing. Particular attention was given to business rules, authentication, ticket availability, booking validation, and cancellation handling.

The project also emphasizes independent understanding of the implementation and the ability to explain technical decisions during code reviews and interviews.

Complete and unedited AI conversation histories are maintained in the `prompts/` directory, as required by the assessment. Only tools actually used during development are included in the final usage record.
