// This code runs on the SERVER, so our secret API key stays safe.

// Small helper: wait for a number of milliseconds
function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function POST(request: Request) {
  // Read the data the form sent us
  const { destination, budget, days } = await request.json();

  // Check that nothing is missing
  if (!destination || !budget || !days) {
    return Response.json({ error: "Please fill in all fields." }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!apiKey || !model) {
    return Response.json(
      { error: "Missing GEMINI_API_KEY or GEMINI_MODEL in .env.local" },
      { status: 500 }
    );
  }

  // The instructions we give the AI. We ask for JSON in a fixed shape.
  const prompt = `Create a ${days}-day trip plan for ${destination} with a total budget of ${budget} Indian rupees.
Reply ONLY with JSON in exactly this shape:
{
  "destination": "string",
  "days": [
    {
      "day": 1,
      "title": "string",
      "places": [{ "name": "string", "description": "string", "estimatedCost": 0, "latitude": 0, "longitude": 0 }],
      "restaurants": [{ "name": "string", "cuisine": "string", "estimatedCost": 0 }]
    }
  ],
  "totalEstimatedCost": 0
}
Use real places and restaurants. Costs are numbers in rupees. Latitude and longitude must be the real decimal coordinates of each place.`;

  try {
    // Try up to 3 times if Gemini is busy (errors 503 or 429)
    let response: Response | null = null;
    let data: any = null;

    for (let attempt = 1; attempt <= 3; attempt++) {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json" },
          }),
          signal: AbortSignal.timeout(30000), // give up after 30 seconds
        }
      );

      data = await response.json();
      console.log("Gemini status:", response.status, data?.error?.message);

      const isBusy = response.status === 503 || response.status === 429;
      if (!isBusy) break; // success or a different error, so stop retrying

      if (attempt < 3) await wait(attempt * 2000); // wait 2s, then 4s
    }

    // If Gemini still returned an error, pass a friendly message along
    if (!response || !response.ok) {
      const busy = response?.status === 503 || response?.status === 429;
      return Response.json(
        {
          error: busy
            ? "The AI is busy right now. Please try again in a minute."
            : data?.error?.message || "The AI request failed.",
        },
        { status: 500 }
      );
    }

    // Pull the text out of Gemini's reply and turn it into an object
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    const trip = JSON.parse(text);

    // Basic check that the reply has the shape we asked for
    if (!trip.days || !Array.isArray(trip.days)) {
      return Response.json(
        { error: "The AI gave an unexpected answer. Try again." },
        { status: 500 }
      );
    }

    return Response.json({ trip });
  } catch (error) {
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}