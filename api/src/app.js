const express = require('express');
const { getPokemon, compare, NotFoundError } = require('./pokemon');

const app = express();
app.disable('x-powered-by');

app.get('/health', (req, res) => {
  res.json({ status: 'ok', environment: process.env.APP_ENV || 'local' });
});

app.get('/pokemon/:name', async (req, res, next) => {
  try {
    res.json(await getPokemon(req.params.name));
  } catch (error) {
    next(error);
  }
});

app.get('/compare', async (req, res, next) => {
  const { a, b } = req.query;
  if (!a || !b) {
    return res.status(400).json({ error: 'Debes indicar dos Pokemon: ?a=...&b=...' });
  }
  try {
    const [first, second] = await Promise.all([getPokemon(a), getPokemon(b)]);
    return res.json({ a: first, b: second, comparison: compare(first, second) });
  } catch (error) {
    return next(error);
  }
});

app.use((error, req, res, next) => {
  if (error instanceof NotFoundError) {
    return res.status(404).json({ error: error.message });
  }
  return res.status(502).json({ error: 'No se pudo consultar PokeAPI' });
});

module.exports = app;
