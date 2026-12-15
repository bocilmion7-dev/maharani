const assert = require('node:assert/strict');
const {buildQuote} = require(process.argv[2]);

const q1 = buildQuote(new Date('2026-12-14T10:00:00+07:00'), 60, 60000, 120000, 50, null);
assert.equal(q1.total, 60000);
assert.equal(q1.dpPercent, 50);
assert.equal(q1.dpAmount, 30000);
assert.equal(q1.fullAmount, 60000);

const q2 = buildQuote(new Date('2026-12-14T10:00:00+07:00'), 60, 60000, null, 50, 20);
assert.equal(q2.total, 48000);
assert.equal(q2.dpAmount, 24000);

const q3 = buildQuote(new Date('2026-12-14T10:00:00+07:00'), 60, 60001, null, 100, null);
assert.equal(q3.dpAmount, 60001);
assert.equal(q3.fullAmount, 60001);

assert.throws(() => buildQuote(new Date('2026-12-14T10:00:00+07:00'), 60, 60000, null, 50, 0));
assert.throws(() => buildQuote(new Date('2026-12-14T10:00:00+07:00'), 60, 60000, null, 50, 101));
assert.throws(() => buildQuote(new Date('invalid'), 60, 60000, null, 50, null));

console.log('quote: 13 assertions passed');
