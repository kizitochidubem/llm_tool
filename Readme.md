# Toolcall

A small Node.js project that uses OpenRouter/OpenAI SDK tool calling for travel logistics.

## What it does

- Sends a travel query to an LLM
- Provides the model with tools for flight schedule, hotel schedule, and currency conversion
- Executes tool calls returned by the model
- Prints the final answer to standard output

## Setup

1. Copy `.env.example` to `.env`
```env
OPENROUTER_API_KEY=your_openrouter_api_key

3. Optionally set the model name:

```env
LLM_MODEL_NAME=poolside/laguna-xs-2.1:free
```

## Install

```bash
npm install
```

## Run

```bash
node main.js
```

## Notes

- If no API key is set, the script exits with an error.
- The script loops until the model returns a final non-tool response.
