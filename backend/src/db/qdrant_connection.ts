import { QdrantClient } from "@qdrant/js-client-rest";

// configure client 
const client = new QdrantClient({
  url: process.env.QDRANT_ENDPOINT_URL || "http://localhost:6333",
  apiKey: process.env.QDRANT_API_KEY,
});

export default client;
