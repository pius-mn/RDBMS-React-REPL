import React from "react";

// We receive this function from parent component
// It lets us change what is written in the SQL editor when user clicks a button
interface GuidedDemoProps {
  setQuery: (newQuery: string) => void;
}

// This is our component that shows helpful "tutorial" buttons
export const GuidedDemo: React.FC<GuidedDemoProps> = ({ setQuery }) => {
  // This array contains all the demo steps
  // Each button has: label (what user sees) + SQL query + danger (red style?)
  const demoSteps = [
    {
      label: "1. Create Table",
      query: "CREATE TABLE users (id:number, name:string) PK id",
      danger: false,
    },
    {
      label: "2. Insert Data",
      query: "INSERT INTO users VALUES (1,'Pius');",
      danger: false,
    },
    {
      label: "3. Read Data (SELECT)",
      query: "SELECT * FROM users",
      danger: false,
    },
    {
      label: "4. Update Data",
      query: "UPDATE users SET name='Pius Update' WHERE id=1",
      danger: false,
    },
    {
      label: "5. Verify Update",
      query: "SELECT * FROM users",
      danger: false,
    },
    {
      label: "6. INNER JOIN Demo",
      query: "SELECT * FROM users JOIN orders ON users.id = orders.user_id",
      danger: false,
    },
    {
      label: "7. Delete Data",
      query: "DELETE FROM users WHERE id=1",
      danger: true, // ← this one will be red
    },
    {
      label: "8. Drop Table",
      query: "DROP TABLE users",
      danger: true,
    },
    {
      label: "9. Clear Database",
      query: "CLEAR",
      danger: true,
    },
  ];

  return (
    // Main container - dark background with some padding and rounded corners
    <div className="bg-gray-900 p-4 rounded-lg border border-gray-700 shadow-lg space-y-3">
      {/* Title of this section */}
      <h4 className="text-white font-semibold mb-2">Guided Demo</h4>

      {/* We go through each demo step and create a button */}
      {demoSteps.map((step, index) => (
        <button
          // We need unique key - index is okay here because list never changes
          key={index}
          // When user clicks → we put this query into the SQL editor
          onClick={() => setQuery(step.query)}
          // Tailwind classes - quite long, but explained below
          className={`
            w-full               // button takes full width
            text-left            // text starts from left
            bg-gray-800          // dark background
            border border-gray-600
            p-3                  // nice padding inside
            rounded-md
            text-gray-200
            hover:bg-gray-700    // when mouse is over
            transition-colors    // smooth color change
            duration-150
            ${step.danger 
              ? "hover:border-red-500 hover:text-red-400" 
              : "hover:border-cyan-500 hover:text-white"}
          `}
        >
          {step.label}
        </button>
      ))}

      {/* Small explanation text at the bottom */}
      <p className="text-gray-500 text-xs mt-4">
        This demo shows how to Create, Read, Update, Delete, 
        make JOINs, and clear the whole database.
      </p>
    </div>
  );
};