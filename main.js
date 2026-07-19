import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

const openrouterKey = process.env.OPENROUTER_API_KEY;
const apiKey = openrouterKey;
const baseURL = "https://openrouter.ai/api/v1";

const openai = new OpenAI({
  apiKey,
  baseURL,
});

const MODEL_NAME = process.env.LLM_MODEL_NAME || "openai/gpt-4o-mini";

const getFlightSchedule = ({ origin, destination }) => ({
  origin,
  destination,
  flight_time_hours: 5.5,
  price_usd: 700,
});

const getHotelSchedule = ({ city }) => ({
  city,
  hotels: [
    { name: "Nairobi Serena", price_usd: 250 },
    { name: "Radisson Blu", price_usd: 200 },
  ],
});

const convertCurrency = ({ amount, from_currency, to_currency }) => {
  const rates = { USD_NGN: 1350 };
  return {
    amount_converted: amount * (rates[`${from_currency}_${to_currency}`] ?? 1),
    currency: to_currency,
  };
};

const tools = [
  {
    type: "function",
    function: {
      name: "get_flight_schedule",
      description:
        "Returns flight duration and price in USD for a given origin and destination",
      parameters: {
        type: "object",
        properties: {
          origin: {
            type: "string",
            description: "The departure city or airport",
          },
          destination: {
            type: "string",
            description: "The destination city or airport",
          },
        },
        required: ["origin", "destination"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_hotel_schedule",
      description:
        "Get available hotel options and nightly prices in USD for a city",
      parameters: {
        type: "object",
        properties: {
          city: {
            type: "string",
            description: "The city to search for hotels",
          },
        },
        required: ["city"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "convert_currency",
      description: "Convert a monetary amount from one currency to another",
      parameters: {
        type: "object",
        properties: {
          amount: {
            type: "number",
            description: "The amount to convert",
          },
          from_currency: {
            type: "string",
            description: "The source currency code, e.g. USD",
          },
          to_currency: {
            type: "string",
            description: "The target currency code, e.g. NGN",
          },
        },
        required: ["amount", "from_currency", "to_currency"],
      },
    },
  },
];

function executeTool(name, args) {
  switch (name) {
    case "get_flight_schedule":
      return getFlightSchedule(args);
    case "get_hotel_schedule":
      return getHotelSchedule(args);
    case "convert_currency":
      return convertCurrency(args);
    default:
      return { error: `Unknown tool: ${name}` };
  }
}

async function main() {
  if (!openrouterKey) {
    console.error(
      "Missing OPENAI_API_KEY or OPENROUTER_API_KEY in .env. Set one of these keys to use the OpenAI SDK."
    );
    process.exit(1);
  }

  const messages = [
    {
      role: "system",
      content:
        "You are an assistant that uses available tools to answer travel logistics requests accurately. Use the provided functions for flight schedule, hotel schedule, and currency conversion when relevant.",
    },
    {
      role: "user",
      content:
        "I'm taking a flight from Lagos to Nairobi for a conference. I would like to know the total flight time back and forth, and the total cost of logistics for this conference if I'm staying for three days.",
    },
  ];

  while (true) {
    const response = await openai.chat.completions.create({
      model: MODEL_NAME,
      messages,
      tools,
      tool_choice: "auto",
    });

    const assistantMessage = response.choices?.[0]?.message;
    if (!assistantMessage) {
      throw new Error("No assistant message returned from the model.");
    }

    const toolCalls = assistantMessage.tool_calls;
    messages.push(assistantMessage);

    if (!toolCalls?.length) {
      console.log(assistantMessage.content ?? "");
      break;
    }

    for (const toolCall of toolCalls) {
      const toolName = toolCall.function.name;
      const args = JSON.parse(toolCall.function.arguments ?? "{}");
      const toolResult = executeTool(toolName, args);

      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: JSON.stringify(toolResult),
      });
    }
  }
}

main().catch((err) => {
  console.error("Fatal error:", err?.message ?? err);
  process.exit(1);
});