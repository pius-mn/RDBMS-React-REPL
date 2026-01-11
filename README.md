
# PesaDB – Simple In-Memory RDBMS  
**Pesapal Junior Developer Challenge '26 Submission**

Lightweight in-memory relational database with SQL-like interface and React web REPL.

## Core Features

- DDL: `CREATE TABLE`, `DROP TABLE`, `CLEAR`
- DML: `INSERT`, `SELECT *`, `UPDATE … WHERE`, `DELETE … WHERE`
- Basic `INNER JOIN`
- Primary key with uniqueness & fast lookup (Map index)
- Basic type validation on insert

## Tech Stack

- TypeScript
- React + Vite
- Tailwind CSS
- Pure JavaScript (no external DB libraries)

## Quick Demo

```sql
-- 1. Create
CREATE TABLE users (id:number, name:string) PK id;

-- 2. Insert
INSERT INTO users VALUES (1,'Pius');

-- 3. Query
SELECT * FROM users;

-- 4. Update
UPDATE users SET name='Pius Updated' WHERE id=1;

-- 5. Join (after creating orders table)
SELECT users.name, orders.amount FROM users JOIN orders ON users.id = orders.user_id;

-- 6. Reset
CLEAR;
```

## Project Structure

```
src/
├── util/
│   ├── PesaDB.ts       # Core DB engine
│   └── sqlExecutor.ts  # SQL parser
├── components/
│   └── GuidedDemo.tsx  # Interactive tutorial sidebar
└── App.tsx             # Main REPL + results view
```

## Live Demo

Interactive web interface with:
- SQL editor (Ctrl/Cmd + Enter to run)
- Real-time results table
- Execution time display
- Guided step-by-step demo buttons
- Clear visual feedback

