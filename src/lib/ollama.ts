const ollamaUrl =
  process.env.OLLAMA_BASE_URL ||
  "http://127.0.0.1:11434";

const chatModel =
  process.env.OLLAMA_CHAT_MODEL ||
  "qwen2.5:3b";

const embeddingModel =
  process.env.OLLAMA_EMBEDDING_MODEL ||
  "nomic-embed-text";

type OllamaChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export async function generateEmbedding(
  text: string
) {
  const response = await fetch(
    `${ollamaUrl}/api/embed`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: embeddingModel,
        input: text,
      }),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Ollama embedding error: ${response.status} ${errorText}`
    );
  }

  const data = await response.json();

  if (
    !data.embeddings ||
    !data.embeddings[0]
  ) {
    throw new Error(
      "Ollama did not return an embedding."
    );
  }

  return data.embeddings[0] as number[];
}

export async function generateChatResponse(
  messages: OllamaChatMessage[]
) {
  const response = await fetch(
    `${ollamaUrl}/api/chat`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: chatModel,
        messages,
        stream: false,
        options: {
          temperature: 0.2,
        },
      }),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Ollama chat error: ${response.status} ${errorText}`
    );
  }

  const data = await response.json();

  const answer =
    data?.message?.content;

  if (!answer) {
    throw new Error(
      "Ollama returned an empty response."
    );
  }

  return answer.trim();
}