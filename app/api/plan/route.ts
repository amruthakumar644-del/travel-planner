// This code runs on the SERVER, so our secret API key stays safe.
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
      "places": [{ "name": "string", "description": "string", "estimatedCost": 0 }],
      "restaurants": [{ "name": "string", "cuisine": "string", "estimatedCost": 0 }]
    }
  ],
  "totalEstimatedCost": 0
}
Use real places and restaurants. Costs are numbers in rupees.`;

  try {
    // Send the prompt to Gemini
    const response = await fetch(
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
      }
    );

    const data = await response.json();

    // If Gemini returned an error, pass its message along
    if (!response.ok) {
      return Response.json(
        { error: data.error?.message || "The AI request failed." },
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