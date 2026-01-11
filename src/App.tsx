// This is the main file that shows the SQL editor and results
import { useState, useRef, useEffect } from "react";
import { executeSQL } from "./util/sqlExecutor"; // This is the function that runs our SQL
import type { Row } from "./util/PesaDB"; // This tells us what a row of data looks like
import { GuidedDemo } from "./components/GuidedDemo"; // The sidebar with example buttons

export default function App() {
  // These are like little boxes that remember things for us
  const [sqlText, setSqlText] = useState("");           // What the user typed in the textarea
  const [queryResults, setQueryResults] = useState<Row[]>([]); // The rows we get back from SELECT
  const [message, setMessage] = useState("");           // Success or error message to show
  const [isRunning, setIsRunning] = useState(false);    // Are we currently running a query?
  const [timeTaken, setTimeTaken] = useState<number | null>(null); // How long the query took

  // This is a reference to the textarea so we can focus it later
  const textArea = useRef<HTMLTextAreaElement>(null);

  // This function runs when user clicks "Execute" or presses Ctrl+Enter
  function runTheQuery() {
    // Don't run if there's no text or if we're already running
    if (sqlText.trim() === "" || isRunning) {
      return;
    }

    // Tell everyone we're starting
    setIsRunning(true);
    setMessage("Executing... please wait");
    setTimeTaken(null); // Clear old time

    // Remember the start time so we can calculate how long it took
    const startTime = performance.now();

    try {
      // Run the SQL code!
      const response = executeSQL(sqlText.trim());

      // Show the results if it's a SELECT query
      if (response.result) {
        setQueryResults(response.result);
      } else {
        setQueryResults([]); // No results
      }

      // Show success message (or whatever came back)
      setMessage(response.msg || "Query finished successfully!");
    } catch (error: any) {
      // Something went wrong
      setQueryResults([]); // Clear old results
      setMessage(error.message || "Sorry, something went wrong");
    } finally {
      // Always do this at the end
      const endTime = performance.now();
      setTimeTaken(endTime - startTime); // Show how many milliseconds it took
      setIsRunning(false); // We're done running now
    }
  }

  // Make Ctrl + Enter (or Cmd + Enter on Mac) run the query
  useEffect(() => {
    function checkKeyboard(event: KeyboardEvent) {
      // Check if user pressed Ctrl (or Cmd) + Enter
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault(); // Stop the normal Enter behavior
        runTheQuery(); // Run our query!
      }
    }

    // Listen for keyboard presses on the whole page
    window.addEventListener("keydown", checkKeyboard);

    // Clean up when component goes away
    return () => {
      window.removeEventListener("keydown", checkKeyboard);
    };
  }, [sqlText, isRunning]); // Only update when these change

  // When the page first loads, put cursor in the textarea
  useEffect(() => {
    if (textArea.current) {
      textArea.current.focus();
    }
  }, []);

  // When user clicks the "Clear" button
  function clearEverything() {
    setSqlText("");           // Empty the textarea
    setQueryResults([]);      // Clear results
    setMessage("");           // Clear message
    setTimeTaken(null);       // Clear time
    if (textArea.current) {
      textArea.current.focus(); // Put cursor back in textarea
    }
  }

  // Decide what color to show the message in
  let messageColor = "text-gray-400"; // default gray
  if (
    message.includes("success") ||
    message.includes("Inserted") ||
    message.includes("Updated") ||
    message.includes("Deleted")
  ) {
    messageColor = "text-emerald-400"; // green for good news
  } else if (
    message.startsWith("Error") ||
    message.includes("not found") ||
    message.includes("exists")
  ) {
    messageColor = "text-rose-500"; // red for errors
  }

  // This is what the user actually sees on the screen
  return (
    <div className="min-h-screen p-6 bg-slate-950 text-slate-100 flex flex-col lg:flex-row gap-6 max-w-[1800px] mx-auto">
      {/* Left side: Editor and Results */}
      <main className="flex-1 flex flex-col gap-6">
        {/* Box with textarea and buttons */}
        <div className="bg-slate-900/80 backdrop-blur-sm p-5 rounded-xl border border-slate-800 shadow-xl">
          <div className="flex justify-between items-center text-slate-400 text-sm mb-3">
            <span className="font-medium">SQL Editor</span>
            {timeTaken !== null && (
              <span className="text-emerald-400/80">
                {timeTaken.toFixed(2)} ms
              </span>
            )}
          </div>

          {/* Big box where user types SQL */}
          <textarea
            ref={textArea}
            className="w-full h-40 bg-slate-950 text-emerald-300 p-4 rounded-lg font-mono text-sm 
                     border border-slate-700 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30 
                     resize-y outline-none transition-all"
            value={sqlText}
            onChange={(event) => setSqlText(event.target.value)}
            placeholder="Write your SQL here... (Ctrl/Cmd + Enter to run)"
            spellCheck={false}
          />

          {/* Buttons: Execute and Clear */}
          <div className="flex flex-wrap gap-3 mt-4">
            <button
              onClick={runTheQuery}
              disabled={isRunning || sqlText.trim() === ""}
              className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold px-6 py-2.5 
                       rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed
                       shadow-lg shadow-cyan-500/20"
            >
              {isRunning ? "Running..." : "Execute"}
            </button>

            <button
              onClick={clearEverything}
              className="bg-slate-800 hover:bg-slate-700 border border-slate-700 
                       text-slate-300 px-6 py-2.5 rounded-lg transition"
            >
              Clear
            </button>
          </div>

          {/* Show message (success or error) */}
          {message && (
            <div className={`mt-4 text-sm font-medium ${messageColor}`}>
              {message}
            </div>
          )}
        </div>

        {/* Box that shows the results table */}
        <div className="bg-slate-900/80 backdrop-blur-sm p-5 rounded-xl border border-slate-800 shadow-xl flex-1 flex flex-col">
          <h3 className="text-cyan-400 font-medium mb-3">Results</h3>

          {queryResults.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
              Run a SELECT query to see results here
            </div>
          ) : (
            <div className="overflow-auto flex-1 rounded border border-slate-700">
              <table className="w-full border-collapse text-sm">
                <thead className="sticky top-0 bg-slate-800/90 backdrop-blur-sm">
                  <tr>
                    {Object.keys(queryResults[0] || {}).map((columnName) => (
                      <th
                        key={columnName}
                        className="p-3 text-left font-medium text-cyan-400 border-b border-slate-700"
                      >
                        {columnName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {queryResults.map((row, rowNumber) => (
                    <tr
                      key={rowNumber}
                      className="hover:bg-slate-800/50 transition-colors"
                    >
                      {Object.values(row).map((value, cellNumber) => (
                        <td
                          key={cellNumber}
                          className="p-3 border-b border-slate-800 whitespace-nowrap"
                        >
                          {value === null || value === undefined ? (
                            <span className="text-slate-600">NULL</span>
                          ) : (
                            value
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Right side: Guided demo buttons */}
      <aside className="w-full lg:w-80 shrink-0">
        <GuidedDemo setQuery={setSqlText} />
      </aside>
    </div>
  );
}