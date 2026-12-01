"use client"; // needed because this page reacts to clicks and typing

import { useState } from "react";

export default function Home() {
  // These variables remember what the user types
  const [destination, setDestination] = useState("");
  const [budget, setBudget] = useState("");
  const [days, setDays] = useState("3");

  // This remembers the text we show after clicking Generate
  const [result, setResult] = useState("");

  // This runs when the user clicks the Generate button
  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault(); // stops the page from reloading
    setResult("Loading... this can take 10 to 20 seconds.");

    try {
      // Send the form data to our server route
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destination, budget, days }),
      });

      const data = await response.json();

      if (!response.ok) {
        setResult(data.error); // show the server's error message
      } else {
        setResult(JSON.stringify(data.trip, null, 2)); // show the trip as text
      }
    } catch (error) {
      setResult("Something went wrong. Please try again.");
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6">
      <h1 className="text-4xl font-bold">AI Travel Planner</h1>
      <p className="mt-3 text-gray-600">
        Pick a destination and budget, and get a complete trip plan.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-8 w-full max-w-md flex flex-col gap-4"
      >
        <input
          type="text"
          placeholder="Destination (e.g. Goa)"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          required
          className="border rounded p-3"
        />

        <input
          type="number"
          placeholder="Budget in ₹ (e.g. 20000)"
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
          required
          min="1"
          className="border rounded p-3"
        />

        <input
          type="number"
          placeholder="Number of days"
          value={days}
          onChange={(e) => setDays(e.target.value)}
          required
          min="1"
          max="14"
          className="border rounded p-3"
        />

        <button
          type="submit"
          className="bg-blue-600 text-white rounded p-3 font-semibold hover:bg-blue-700"
        >
          Generate Trip
        </button>
      </form>

      {/* Only shows after the button is clicked */}
      {result && (
        <pre className="mt-6 p-4 border rounded bg-gray-50 text-gray-900 w-full max-w-2xl whitespace-pre-wrap text-sm">
          {result}
        </pre>
      )}
    </main>
  );
}