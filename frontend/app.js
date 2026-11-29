const API = '/api';

async function fetchJson(url) {
  const response = await fetch(url);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Error al consultar la API');
  }
  return data;
}

function card(pokemon) {
  const types = pokemon.types.map((t) => `<span class="type">${t}</span>`).join('');
  const stats = Object.entries(pokemon.stats)
    .map(([name, value]) => `<tr><td>${name}</td><td>${value}</td></tr>`)
    .join('');
  return `
    <div class="card">
      <img src="${pokemon.image || ''}" alt="${pokemon.name}">
      <h3>#${pokemon.id} ${pokemon.name}</h3>
      <div>${types}</div>
      <table>${stats}</table>
    </div>`;
}

function showError(element, message) {
  element.innerHTML = `<p class="error">${message}</p>`;
}

document.getElementById('search-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const output = document.getElementById('search-result');
  const name = document.getElementById('search-input').value;
  try {
    output.innerHTML = card(await fetchJson(`${API}/pokemon/${encodeURIComponent(name)}`));
  } catch (error) {
    showError(output, error.message);
  }
});

document.getElementById('compare-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const output = document.getElementById('compare-result');
  const a = encodeURIComponent(document.getElementById('compare-a').value);
  const b = encodeURIComponent(document.getElementById('compare-b').value);
  try {
    const data = await fetchJson(`${API}/compare?a=${a}&b=${b}`);
    const rows = Object.entries(data.comparison)
      .map(([stat, v]) => `<tr><td>${stat}</td><td>${v[data.a.name]}</td><td>${v[data.b.name]}</td><td>${v.winner}</td></tr>`)
      .join('');
    output.innerHTML = `
      <div class="cards">${card(data.a)}${card(data.b)}</div>
      <table>
        <tr><th>Stat</th><th>${data.a.name}</th><th>${data.b.name}</th><th>Gana</th></tr>
        ${rows}
      </table>`;
  } catch (error) {
    showError(output, error.message);
  }
});

fetchJson(`${API}/health`)
  .then((data) => { document.getElementById('env').textContent = `ambiente: ${data.environment}`; })
  .catch(() => { document.getElementById('env').textContent = 'API no disponible'; });
