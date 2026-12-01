"use client"; // needed because this page reacts to clicks and typing

import { useState } from "react";
import dynamic from "next/dynamic";

// Load the map only in the browser (Leaflet needs the browser)

const TripMap = dynamic(() => import("../components/TripMap"), { ssr: false });

// These "types" describe the shape of the data the AI sends back
type Place = {
  name: string;
  description: string;
  estimatedCost: number;
  latitude: number;
  longitude: number;
};
type Restaurant = { name: string; cuisine: string; estimatedCost: number };
type Day = {
  day: number;
  title: string;
  places: Place[];
  restaurants: Restaurant[];
};
type Trip = {
  destination: string;
  days: Day[];
  totalEstimatedCost: number;
};

export default function Home() {
  // What the user types
  const [destination, setDestination] = useState("");
  const [budget, setBudget] = useState("");
  const [days, setDays] = useState("3");

  // The trip we get back, plus loading and error states
  const [trip, setTrip] = useState<Trip | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // This runs when the user clicks the Generate button
  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault(); // stops the page from reloading
    setLoading(true);
    setError("");
    setTrip(null);

    try {
      // Send the form data to our server route
      const response = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destination, budget, days }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error); // show the server's error message
      } else {
        setTrip(data.trip); // save the trip so we can show it
      }
    } catch (err) {
      setError("Something went wrong. Please try again.");
    }

    setLoading(false);
  }

  return (
    <main className="min-h-screen flex flex-col items-center p-6 pt-12">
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
          disabled={loading}
          className="bg-blue-600 text-white rounded p-3 font-semibold hover:bg-blue-700 disabled:bg-gray-400"
        >
          {loading ? "Planning your trip..." : "Generate Trip"}
        </button>
      </form>

      {/* Error message */}
      {error && (
        <p className="mt-6 p-4 border border-red-300 rounded bg-red-50 text-red-700 max-w-md">
          {error}
        </p>
      )}

      {/* The trip: a map, then one card per day */}
      {trip && (
        <section className="mt-10 w-full max-w-3xl flex flex-col gap-6 text-gray-900">
          <h2 className="text-2xl font-bold text-center text-inherit">
            Your trip to {trip.destination}
          </h2>

          <TripMap
            places={trip.days.flatMap((d) =>
              d.places.map((p) => ({
                name: p.name,
                day: d.day,
                latitude: p.latitude,
                longitude: p.longitude,
              }))
            )}
          />

          {trip.days.map((day) => (
            <div
              key={day.day}
              className="border rounded-lg p-5 bg-white shadow-sm"
            >
              <h3 className="text-xl font-semibold">
                Day {day.day}: {day.title}
              </h3>

              <h4 className="mt-4 font-semibold">Places to visit</h4>
              <ul className="mt-2 flex flex-col gap-3">
                {day.places.map((place) => (
                  <li key={place.name}>
                    <p className="font-medium">
                      {place.name}{" "}
                      <span className="text-gray-500 font-normal">
                        (₹{place.estimatedCost})
                      </span>
                    </p>
                    <p className="text-sm text-gray-600">{place.description}</p>
                  </li>
                ))}
              </ul>

              <h4 className="mt-4 font-semibold">Where to eat</h4>
              <ul className="mt-2 flex flex-col gap-2">
                {day.restaurants.map((restaurant) => (
                  <li key={restaurant.name}>
                    <span className="font-medium">{restaurant.name}</span>{" "}
                    <span className="text-sm text-gray-600">
                      {restaurant.cuisine} (₹{restaurant.estimatedCost})
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <p className="text-center font-semibold text-lg">
            Total estimated cost: ₹{trip.totalEstimatedCost}
          </p>
        </section>
      )}
    </main>
  );
}