const assert=require('node:assert/strict');const {paymentTransition:t}=require(process.argv[2]);
for(const [a,b,c] of [['pending','settlement','paid'],['expired','settlement','paid'],['pending','expire','expired'],['expired','expire',null],['paid','expire',null],['refunded','settlement',null],['pending','pending',null],['pending','deny','expired'],['pending','cancel','expired']])assert.equal(t(a,b),c);
console.log('9 payment state assertions passed');
