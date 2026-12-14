const assert=require('node:assert/strict');
const {validBookingStart}=require(process.argv[2]);
const now=Date.parse('2026-01-01T10:00:00+07:00');
for(const [date,expected] of [['2026-01-01T10:00:00+07:00',true],['2026-01-01T10:30:00+07:00',true],['2026-01-01T10:15:00+07:00',false],['2026-01-01T09:30:00+07:00',false],['invalid',false],['2026-01-01T10:30:01+07:00',false]])assert.equal(validBookingStart(new Date(date),now),expected);
console.log('6 booking-time assertions passed');
