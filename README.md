# Bank Account Management System (Event Sourcing & CQRS)

This project is a fully functional bank account management API built with Node.js, TypeScript, PostgreSQL, and Docker. It utilizes Event Sourcing for auditability and CQRS for optimized read and write models.

## Architecture

- **Event Store**: PostgreSQL `events` table stores immutable domain events.
- **Aggregates**: `BankAccount` handles business logic and state reconstruction.
- **Snapshots**: Periodic snapshots (every 50 events) for faster state reconstruction.
- **Projections**: Read models (`account_summaries`, `transaction_history`) updated asynchronously or synchronously upon event persistence.
- **CQRS**: Separate models for commands (Write) and queries (Read).

## Prerequisites

- Docker and Docker Compose

## Getting Started

1. Clone the repository.
2. Create a `.env` file based on `.env.example`.
3. Run the application:
   ```bash
   docker-compose up --build
   ```

## API Endpoints

### Commands
- `POST /api/accounts`: Create a new account.
- `POST /api/accounts/{accountId}/deposit`: Deposit funds.
- `POST /api/accounts/{accountId}/withdraw`: Withdraw funds.
- `POST /api/accounts/{accountId}/close`: Close account (balance must be zero).

### Queries
- `GET /api/accounts/{accountId}`: Get current account summary.
- `GET /api/accounts/{accountId}/events`: Get full event stream.
- `GET /api/accounts/{accountId}/balance-at/{timestamp}`: Time-travel query.
- `GET /api/accounts/{accountId}/transactions`: Paginated transaction history.

### Admin
- `POST /api/projections/rebuild`: Rebuild read model projections from the event store.
- `GET /api/projections/status`: Get current status and lag of projections.

## Requirements Checklist

- [x] Dockerized (PostgreSQL + Node.js)
- [x] Event Sourcing (events table)
- [x] Snapshotting (snapshots table, triggered every 50 events)
- [x] Read Model Projections (account_summaries, transaction_history)
- [x] Time-travel queries
- [x] Paginated transaction history
- [x] Projection rebuild functionality
- [x] Health checks and environment variables
