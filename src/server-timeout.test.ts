// `serverTimeout` becomes the API's `timeout` query parameter on GET and POST routes.
import assert from 'node:assert/strict';
import { OSMFeatures } from './index.js';

const sent: Array<string | null> = [];
const fetchFn = (async (url: string | URL) => {
  sent.push(new URL(url).searchParams.get('timeout'));
  return new Response(JSON.stringify({ type: 'FeatureCollection', features: [], total: 0 }));
}) as typeof fetch;

const client = new OSMFeatures('key', { apiBaseUrl: 'https://api.test' });
const bbox = '0,0,0.1,0.1';
const origin = { lat: 0, lon: 0 };

await client.query({ bbox, serverTimeout: 7 }, { fetchFn });
await client.count({ bbox, serverTimeout: 7 }, { fetchFn });
await client.density({ bbox, tags: 'amenity', serverTimeout: 7 }, { fetchFn });
await client.places_search({ bbox, bboxTiles: 2, serverTimeout: 7 }, { fetchFn });
await client.places_details({ osmType: 'node/1', serverTimeout: 7 }, { fetchFn });
await client.routes_isochrone({ origin, maxDistanceM: 100, serverTimeout: 7 }, { fetchFn });
await client.query({ bbox }, { fetchFn });
assert.deepEqual(sent, [...Array(7).fill('7'), null]);

const relayed = client.resolveRequest({ server_timeout: '7', timeout: '30' }, { bbox });
assert.equal(relayed.serverTimeout, 7);
assert.equal(relayed.timeout, 30);
assert.equal(client.resolveCountRequest({ serverTimeout: '7' }).serverTimeout, 7);
assert.equal(client.resolveDensityRequest({ server_timeout: '7' }).serverTimeout, 7);
