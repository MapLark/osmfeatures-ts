import assert from 'node:assert/strict';
import {
  bboxFromNominatim,
  geocodeResult,
  geocodeReverseResult,
  geocodeStatusResult,
} from './geocode.js';

assert.equal(
  bboxFromNominatim(['59.3032122', '59.3213931', '18.0260682', '18.1071724']),
  '18.0260682,59.3032122,18.1071724,59.3213931',
);
assert.equal(bboxFromNominatim(['59.3', '59.4', '18.0']), null);
assert.equal(bboxFromNominatim(null), null);
assert.equal(bboxFromNominatim(['', '59.4', '18.0', '18.1']), null);

const named = geocodeResult(
  [{ lat: '59.3', lon: '18.07', name: 'Stockholm', display_name: '' }],
  'q',
);
assert.equal(named.status, 'ok');
assert.equal(named.place?.label, 'Stockholm');
assert.equal(named.place?.bbox, null);

const queryLabel = geocodeResult([{ lat: 59.3, lon: 18.07 }], 'fallback');
assert.equal(queryLabel.status, 'ok');
assert.equal(queryLabel.place?.label, 'fallback');
assert.equal(queryLabel.place?.lat, 59.3);
assert.equal(queryLabel.place?.lon, 18.07);
assert.equal(queryLabel.place?.osm_type, undefined);
assert.equal(queryLabel.place?.osm_id, undefined);

const typed = geocodeResult(
  [{ lat: 1, lon: 2, osm_type: 'node', osm_id: 42, display_name: 'N' }],
  'q',
);
assert.equal(typed.place?.osm_type, 'node');
assert.equal(typed.place?.osm_id, 42);

assert.deepEqual(
  geocodeReverseResult({ error: 'Unable to geocode' }, '0,-30'),
  { status: 'no_results', reason: 'Unable to geocode', place: null },
);

assert.deepEqual(
  geocodeStatusResult({ status: 700, message: 'Geocoder unavailable' }),
  { status: 'unavailable', message: 'Geocoder unavailable' },
);
assert.deepEqual(
  geocodeStatusResult(null),
  { status: 'unavailable', message: 'Geocoder status was not JSON.' },
);

console.log('geocode checks passed');
