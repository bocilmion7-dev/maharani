const assert=require('node:assert/strict');const {canAdminAct:c,validReportDate:d}=require(process.argv[2]);
for(const [r,a,v] of [['superadmin','branch_update',true],['manager','branch_update',false],['manager','menu_update',true],['fnb','menu_update',false],['cashier','walkin',true],['roomstaff','state',true],['roomstaff','refund',false],['manager','promo_toggle',false],['superadmin','unknown',false],['unknown','item',false],['receptionist','content_save',false]])assert.equal(c(r,a),v);
for(const [x,v] of [['2024-02-29',true],['2025-02-29',false],['2026-04-31',false],['2026-12-14',true],['2026-1-01',false]])assert.equal(d(x),v);
console.log('Admin policy: 16 assertions passed');
