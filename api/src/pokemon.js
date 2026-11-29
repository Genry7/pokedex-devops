const POKEAPI_URL = process.env.POKEAPI_URL || 'https://pokeapi.co/api/v2';

class NotFoundError extends Error {}

function simplify(data) {
  const stats = {};
  for (const item of data.stats) {
    stats[item.stat.name] = item.base_stat;
  }
  return {
    id: data.id,
    name: data.name,
    image:
      data.sprites?.other?.['official-artwork']?.front_default ||
      data.sprites?.front_default ||
      null,
    types: data.types.map((t) => t.type.name),
    height: data.height,
    weight: data.weight,
    stats,
  };
}

async function getPokemon(nameOrId) {
  const key = String(nameOrId).trim().toLowerCase();
  const response = await fetch(`${POKEAPI_URL}/pokemon/${encodeURIComponent(key)}`);
  if (response.status === 404) {
    throw new NotFoundError(`Pokemon "${key}" no encontrado`);
  }
  if (!response.ok) {
    throw new Error(`PokeAPI respondio con estado ${response.status}`);
  }
  return simplify(await response.json());
}

function compare(a, b) {
  const result = {};
  for (const stat of Object.keys(a.stats)) {
    const valueA = a.stats[stat];
    const valueB = b.stats[stat] ?? 0;
    let winner = 'empate';
    if (valueA > valueB) winner = a.name;
    else if (valueB > valueA) winner = b.name;
    result[stat] = { [a.name]: valueA, [b.name]: valueB, winner };
  }
  return result;
}

module.exports = { getPokemon, compare, simplify, NotFoundError };
