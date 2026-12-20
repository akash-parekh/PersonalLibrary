import { handleRequest } from "./handler.ts";

if (import.meta.main) Deno.serve((request) => handleRequest(request));

export { handleRequest };
