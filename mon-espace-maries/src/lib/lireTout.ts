// Lit toutes les lignes d'une requête, par paquets : Supabase n'en renvoie jamais plus
// de 1 000 à la fois (sans cela, les derniers couples seraient coupés).
// La requête doit être triée sur une colonne unique (ex. « id ») pour un découpage stable.
export async function lireTout<T>(
  requete: (de: number, a: number) => PromiseLike<{ data: T[] | null; error: { message: string; code?: string } | null }>,
  taille = 1000,
): Promise<T[]> {
  const tout: T[] = [];
  for (let de = 0; ; de += taille) {
    const { data, error } = await requete(de, de + taille - 1);
    if (error) throw error;
    tout.push(...(data ?? []));
    if (!data || data.length < taille) return tout;
  }
}
