export class ApiError extends Error {
  constructor(public status: number) {
    super(`La requête a échoué (${status}).`);
  }
}

// À utiliser une fois les contrats OpenAPI validés. Aucun repli silencieux vers les fixtures.
export async function apiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base) throw new Error("L’adresse de l’API n’est pas configurée.");
  if (!path.startsWith("/") || path.startsWith("//")) throw new Error("Chemin API invalide.");
  const response = await fetch(`${base.replace(/\/$/, "")}${path}`, {
    ...options,
    headers: { Accept: "application/json", ...options?.headers },
    cache: "no-store",
  });
  if (!response.ok) throw new ApiError(response.status);
  return response.json() as Promise<T>;
}
