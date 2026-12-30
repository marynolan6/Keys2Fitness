import { createServer } from "node:http";

// Keep the USDA API key on the server.
const API_KEY = process.env.USDA_API_KEY;
const PORT = 3001;

if (!API_KEY) {
  throw new Error("Missing USDA_API_KEY.");
}

// Convert USDA search results into our app's catalog format.
function convertFood(food) {
  const nutrient = (id, unit) =>
    food.foodNutrients?.find(
      (item) =>
        item.nutrientId === id &&
        item.unitName?.toLowerCase() === unit
    )?.value;

  const reference = {
    calories: nutrient(1008, "kcal"),
    protein: nutrient(1003, "g"),
    carbs: nutrient(1005, "g"),
    fats: nutrient(1004, "g"),
  };

  // Do not treat missing nutrition information as zero.
  if (
    !food.fdcId ||
    !food.description ||
    !Object.values(reference).every(
      (value) => Number.isFinite(value) && value >= 0
    )
  ) {
    return null;
  }

  return {
    id: `usda-${food.fdcId}`,
    name: food.description,
    measures: [{ unit: "g", amount: 100 }],
    reference,
  };
}

const server = createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json");
  // Allow the local Expo web app, not arbitrary websites, to use the dev API.
  const origin = req.headers.origin;
  if (origin) {
    if (!/^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin)) {
      res.writeHead(403);
      return res.end(JSON.stringify({ error: "Origin not allowed" }));
    }
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }

  const url = new URL(req.url, "http://localhost");

  // Only allow requests to the food search endpoint.
  if (req.method !== "GET" || url.pathname !== "/foods/search") {
    res.writeHead(404);
    return res.end(JSON.stringify({ error: "Not found" }));
  }

  const query = url.searchParams.get("query")?.trim() || "";

  if (query.length < 2 || query.length > 100) {
    res.writeHead(400);
    return res.end(JSON.stringify({ error: "Invalid search query" }));
  }

  try {
    const endpoint = new URL(
      "https://api.nal.usda.gov/fdc/v1/foods/search"
    );

    endpoint.searchParams.set("api_key", API_KEY);

    // Request generic foods from USDA.
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query,
        pageSize: 20,
        dataType: ["SR Legacy", "Survey (FNDDS)"],
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      throw new Error("USDA search failed.");
    }

    const data = await response.json();

    // Convert database results and remove incomplete entries.
    const foods = (data.foods || [])
      .map(convertFood)
      .filter(Boolean);

    res.end(JSON.stringify(foods));
  } catch {
    res.writeHead(502);
    res.end(
      JSON.stringify({ error: "Food search is unavailable." })
    );
  }
});

// Initially bind to your computer only for local testing.
server.listen(PORT, "127.0.0.1", () => {
  console.log(`Food API running at http://localhost:${PORT}`);
});