// These are the only two types of data we allow in our tables
export type ColumnType = 'string' | 'number';

// A row is just an object with column names as keys and any values
export type Row = Record<string, any>;

export class PesaDB {
  // This is where we keep ALL tables
  // It's like a big dictionary: table name → table information
  private tables: Record<string, {
    rows: Row[],                    // all the data rows
    schema: Record<string, ColumnType>, // what type each column should be
    pk: string,                     // name of the primary key column
    index: Map<any, number>         // fast way to find row by primary key value
  }> = {};

  /**
   * Creates a new empty table
   */
  createTable(tableName: string, columnTypes: Record<string, ColumnType>, primaryKey: string) {
    // 1. Check if table with this name already exists
    if (this.tables[tableName]) {
      throw new Error(`Table "${tableName}" already exists!`);
    }

    // 2. Check if primary key column exists in the schema
    if (!columnTypes[primaryKey]) {
      throw new Error(`Primary key "${primaryKey}" is not in the column list!`);
    }

    // 3. Create the new table structure
    const newTable = {
      rows: [],                    // starts empty
      schema: columnTypes,         // save what types columns should have
      pk: primaryKey,              // remember which column is the primary key
      index: new Map()             // empty map for quick lookups
    };

    // 4. Save the new table
    this.tables[tableName] = newTable;

    return `Table "${tableName}" created successfully.`;
  }

  /**
   * Removes a table completely
   */
  dropTable(tableName: string) {
    if (!this.tables[tableName]) {
      throw new Error(`Table "${tableName}" does not exist!`);
    }

    delete this.tables[tableName];
    return `Table "${tableName}" has been dropped.`;
  }

  /**
   * Adds one new row of data to a table
   */
  insert(tableName: string, newRowData: Row) {
    // Get the table we're working with
    const table = this.tables[tableName];
    if (!table) {
      throw new Error(`Table "${tableName}" does not exist!`);
    }

    // Get the value that should be the primary key
    const primaryKeyValue = newRowData[table.pk];

    // Check if this primary key already exists (no duplicates allowed)
    if (table.index.has(primaryKeyValue)) {
      throw new Error(`Duplicate primary key value: "${primaryKeyValue}"`);
    }

    // Check that every column has correct type
    for (const columnName in table.schema) {
      const expectedType = table.schema[columnName];
      const actualValue = newRowData[columnName];

      if (typeof actualValue !== expectedType) {
        throw new Error(
          `Wrong type for column "${columnName}". ` +
          `Expected ${expectedType}, got ${typeof actualValue}`
        );
      }
    }

    // Add the new row to the list of rows
    // (we make a copy {...newRowData} so nobody can change original object)
    const rowIndex = table.rows.push({ ...newRowData }) - 1;

    // Save in index: primaryKeyValue → position in array
    table.index.set(primaryKeyValue, rowIndex);

    return `Inserted 1 row into "${tableName}".`;
  }

  /**
   * Returns all rows from a table (as copies)
   */
  select(tableName: string): Row[] {
    const table = this.tables[tableName];
    if (!table) {
      throw new Error(`Table "${tableName}" does not exist!`);
    }

    // Return copies of all rows so nobody can change real data
    const copies = [];
    for (const row of table.rows) {
      copies.push({ ...row });
    }
    return copies;
  }

  /**
   * Updates some columns of one row (found by primary key)
   */
  update(tableName: string, primaryKeyValue: any, changes: Partial<Row>) {
    const table = this.tables[tableName];
    if (!table) throw new Error(`Table "${tableName}" does not exist!`);

    const rowIndex = table.index.get(primaryKeyValue);
    if (rowIndex === undefined) {
      throw new Error(`No record found with primary key: "${primaryKeyValue}"`);
    }

    // Important: we never allow changing the primary key!
    delete changes[table.pk];

    // Apply all changes to the existing row
    const currentRow = table.rows[rowIndex];
    table.rows[rowIndex] = { ...currentRow, ...changes };

    return `Updated 1 row in "${tableName}".`;
  }

  /**
   * Deletes one row by its primary key value
   */
  delete(tableName: string, primaryKeyValue: any) {
    const table = this.tables[tableName];
    if (!table) throw new Error(`Table "${tableName}" does not exist!`);

    const rowIndex = table.index.get(primaryKeyValue);
    if (rowIndex === undefined) {
      throw new Error(`No record found with primary key: "${primaryKeyValue}"`);
    }

    // Remove the row from array
    table.rows.splice(rowIndex, 1);

    // Because we removed a row, all indexes after it are now wrong
    // We need to rebuild the index completely
    this.rebuildIndex(tableName);

    return `Deleted 1 row from "${tableName}".`;
  }

  /**
   * Combines rows from two tables where the keys match
   * Warning: if both tables have same column name → last table wins!
   */
  join(tableAName: string, tableBName: string, keyInA: string, keyInB: string): Row[] {
    const tableA = this.tables[tableAName];
    const tableB = this.tables[tableBName];

    if (!tableA || !tableB) {
      throw new Error("One or both tables do not exist!");
    }

    const result: Row[] = [];

    // Go through every row in table A
    for (const rowA of tableA.rows) {
      // Look at every row in table B
      for (const rowB of tableB.rows) {
        // If the join keys match → we found a match!
        if (rowA[keyInA] === rowB[keyInB]) {
          // Combine both rows into one new object
          const combined = { ...rowA, ...rowB };
          result.push(combined);
        }
      }
    }

    return result;
  }

  /**
   * Removes ALL tables and data (complete reset)
   */
  clear(): string {
    const howManyTables = Object.keys(this.tables).length;

    // Delete everything by creating new empty object
    this.tables = {};

    if (howManyTables === 0) {
      return "Database was already empty.";
    }

    return `Database cleared (${howManyTables} table${howManyTables === 1 ? '' : 's'} removed)`;
  }

  // Helper method - rebuilds the index after delete
  private rebuildIndex(tableName: string) {
    const table = this.tables[tableName];

    // Start with empty index
    table.index.clear();

    // Go through all rows again and remember their new positions
    for (let i = 0; i < table.rows.length; i++) {
      const row = table.rows[i];
      const pkValue = row[table.pk];
      table.index.set(pkValue, i);
    }
  }
}