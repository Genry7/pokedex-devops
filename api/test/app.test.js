const request = require('supertest');
const app = require('../src/app');

function fakePokemon(id, name, attack) {
  return {
    id,
    name,
    height: 4,
    weight: 60,
    sprites: { front_default: `https://img/${name}.png`, other: {} },
    types: [{ type: { name: 'electric' } }],
    stats: [
      { base_stat: 35, stat: { name: 'hp' } },
      { base_stat: attack, stat: { name: 'attack' } },
    ],
  };
}

const database = {
  pikachu: fakePokemon(25, 'pikachu', 55),
  charmander: fakePokemon(4, 'charmander', 52),
  ditto: fakePokemon(132, 'ditto', 55),
};

function mockFetch() {
  return jest.spyOn(global, 'fetch').mockImplementation(async (url) => {
    const name = url.split('/').pop();
    if (name === 'error') {
      return { ok: false, status: 500 };
    }
    if (!database[name]) {
      return { ok: false, status: 404 };
    }
    return { ok: true, status: 200, json: async () => database[name] };
  });
}

beforeEach(() => mockFetch());
afterEach(() => jest.restoreAllMocks());

describe('GET /health', () => {
  it('responde ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('muestra el ambiente configurado', async () => {
    process.env.APP_ENV = 'dev';
    const res = await request(app).get('/health');
    expect(res.body.environment).toBe('dev');
    delete process.env.APP_ENV;
  });
});

describe('GET /pokemon/:name', () => {
  it('devuelve los datos resumidos', async () => {
    const res = await request(app).get('/pokemon/Pikachu');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: 25,
      name: 'pikachu',
      image: 'https://img/pikachu.png',
      types: ['electric'],
      height: 4,
      weight: 60,
      stats: { hp: 35, attack: 55 },
    });
  });

  it('prefiere la imagen oficial si existe', async () => {
    database.pikachu.sprites.other = { 'official-artwork': { front_default: 'https://img/oficial.png' } };
    const res = await request(app).get('/pokemon/pikachu');
    expect(res.body.image).toBe('https://img/oficial.png');
    database.pikachu.sprites.other = {};
  });

  it('devuelve null si no hay imagen', async () => {
    const sprites = database.pikachu.sprites;
    database.pikachu.sprites = undefined;
    const res = await request(app).get('/pokemon/pikachu');
    expect(res.body.image).toBeNull();
    database.pikachu.sprites = sprites;
  });

  it('responde 404 si no existe', async () => {
    const res = await request(app).get('/pokemon/noexiste');
    expect(res.status).toBe(404);
    expect(res.body.error).toContain('noexiste');
  });

  it('responde 502 si PokeAPI falla', async () => {
    const res = await request(app).get('/pokemon/error');
    expect(res.status).toBe(502);
  });
});

describe('GET /compare', () => {
  it('compara dos pokemon', async () => {
    const res = await request(app).get('/compare?a=pikachu&b=charmander');
    expect(res.status).toBe(200);
    expect(res.body.comparison.attack.winner).toBe('pikachu');
    expect(res.body.comparison.hp.winner).toBe('empate');
  });

  it('detecta cuando gana el segundo', async () => {
    const res = await request(app).get('/compare?a=charmander&b=ditto');
    expect(res.body.comparison.attack.winner).toBe('ditto');
  });

  it('responde 400 si falta un parametro', async () => {
    const res = await request(app).get('/compare?a=pikachu');
    expect(res.status).toBe(400);
  });

  it('responde 404 si uno no existe', async () => {
    const res = await request(app).get('/compare?a=pikachu&b=noexiste');
    expect(res.status).toBe(404);
  });
});
