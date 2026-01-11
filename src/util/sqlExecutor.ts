import { PesaDB, type Row } from "./PesaDB";

const db = new PesaDB();

// This function takes SQL string and tries to understand and run it
export function executeSQL(sql: string): { result?: Row[]; msg?: string } {
    // 1. Clean up the SQL - remove spaces at start/end and last semicolon
    let cleanSql = sql.trim();
    if (cleanSql.endsWith(";")) {
        cleanSql = cleanSql.slice(0, -1); // remove last ;
    }

    // If after cleaning there's nothing → tell user it's empty
    if (cleanSql === "") {
        return { msg: "Empty query" };
    }

    // Get first word → this tells us what kind of command it is
    const firstWord = cleanSql.split(" ")[0].toUpperCase();

    // We use switch to decide what to do based on first word
    switch (firstWord) {
        // ────────────── CREATE TABLE ───────────────────────
        case "CREATE": {
            // Example: CREATE TABLE users (id:number, name:string) PK id

            const match = cleanSql.match(/CREATE TABLE (\w+) \((.*)\) PK (\w+)/i);
            if (!match) {
                throw new Error("Wrong CREATE syntax!\nExample: CREATE TABLE users (id:number, name:string) PK id");
            }

            const tableName = match[1];         // users
            const columnsPart = match[2];       // id:number, name:string
            const primaryKey = match[3];        // id

            // Prepare empty object for column types
            const schema: Record<string, "string" | "number"> = {};

            // Split columns and fill the schema object
            const columnDefinitions = columnsPart.split(",");
            for (const part of columnDefinitions) {
                const trimmed = part.trim();
                const [columnName, columnType] = trimmed.split(":");
                
                if (!columnName || !columnType) continue;

                schema[columnName.trim()] = columnType.trim() as "string" | "number";
            }

            // Ask database to create table
            const message = db.createTable(tableName, schema, primaryKey);
            return { msg: message };
        }

        // ────────────── DROP TABLE ─────────────────────────
        case "DROP": {
            const match = cleanSql.match(/DROP TABLE (\w+)/i);
            if (!match) {
                throw new Error("Wrong DROP syntax! Use: DROP TABLE table_name");
            }

            const tableName = match[1];
            const message = db.dropTable(tableName);
            return { msg: message };
        }

        // ────────────── INSERT ─────────────────────────────
        case "INSERT": {
            const match = cleanSql.match(/INSERT INTO (\w+) VALUES \((.*)\)/i);
            if (!match) {
                throw new Error("Wrong INSERT! Example: INSERT INTO users VALUES (1,'Anna')");
            }

            const tableName = match[1];
            const valuesPart = match[2];

            // Split values and remove quotes from strings
            const values = valuesPart.split(",").map(v => v.trim().replace(/^'|'$/g, ""));

            // Get table info (we use type any for now - not best practice but simple)
            const table = (db as any).tables[tableName];
            if (!table) {
                throw new Error(`Table "${tableName}" does not exist!`);
            }

            // Create new row object
            const newRow: Row = {};

            // Match values to column names in order
            const columnNames = Object.keys(table.schema);
            for (let i = 0; i < columnNames.length; i++) {
                const column = columnNames[i];
                const value = values[i] || null;

                if (table.schema[column] === "number") {
                    newRow[column] = Number(value);
                } else {
                    newRow[column] = value;
                }
            }

            const message = db.insert(tableName, newRow);
            return { msg: message };
        }

        // ────────────── SELECT ─────────────────────────────
        case "SELECT": {
            // Two main cases: normal SELECT * FROM ... or JOIN

            // First - check if this is simple SELECT without JOIN
            if (!cleanSql.toUpperCase().includes("JOIN")) {
                const match = cleanSql.match(/SELECT\s+\*\s+FROM\s+(\w+)/i);
                if (match) {
                    const tableName = match[1];
                    const rows = db.select(tableName);
                    return { result: rows };
                }

                throw new Error("I understand only: SELECT * FROM table_name");
            }

            // ── Simple JOIN version ──
            // We support only SELECT * FROM t1 JOIN t2 ON t1.xx = t2.yy
            const match = cleanSql.match(
                /SELECT\s+\*\s+FROM\s+(\w+)\s+JOIN\s+(\w+)\s+ON\s+(\w+)\.(\w+)\s*=\s*(\w+)\.(\w+)/i
            );

            if (!match) {
                throw new Error(
                    "JOIN format example:\n" +
                    "SELECT * FROM users JOIN orders ON users.id = orders.user_id"
                );
            }

            const table1 = match[1];
            const table2 = match[2];
            const key1 = match[4];  // from table1
            const key2 = match[6];  // from table2

            const joinedRows = db.join(table1, table2, key1, key2);
            return { result: joinedRows };
        }

        // ────────────── UPDATE ─────────────────────────────
        case "UPDATE": {
            const match = cleanSql.match(
                /UPDATE (\w+) SET (\w+) *= *'?(.+?)'? WHERE (\w+)=('?\d+'?)/i
            );

            if (!match) {
                throw new Error("UPDATE example: UPDATE users SET name='Anna' WHERE id=1");
            }

            const tableName = match[1];
            const columnToChange = match[2];
            const newValue = match[3];
            const pkValueRaw = match[5];

            // Try to make pk value number if possible
            let pkValue: string | number = pkValueRaw;
            if (!isNaN(Number(pkValueRaw))) {
                pkValue = Number(pkValueRaw);
            } else {
                pkValue = pkValueRaw.replace(/'/g, "");
            }

            const message = db.update(tableName, pkValue, { [columnToChange]: newValue });
            return { msg: message };
        }

        // ────────────── DELETE ─────────────────────────────
        case "DELETE": {
            const match = cleanSql.match(/DELETE FROM (\w+) WHERE (\w+)=('?\d+'?)/i);

            if (!match) {
                throw new Error("DELETE example: DELETE FROM users WHERE id=5");
            }

            const tableName = match[1];
            const pkValueRaw = match[3];

            let pkValue: string | number = pkValueRaw;
            if (!isNaN(Number(pkValueRaw))) {
                pkValue = Number(pkValueRaw);
            } else {
                pkValue = pkValueRaw.replace(/'/g, "");
            }

            const message = db.delete(tableName, pkValue);
            return { msg: message };
        }

        // ────────────── CLEAR / RESET ──────────────────────
        case "CLEAR":
        case "RESET": {
            const message = db.clear();
            return { msg: message };
        }

        // Unknown command
        default:
            throw new Error(`Sorry, I don't know command: ${firstWord}`);
    }
}