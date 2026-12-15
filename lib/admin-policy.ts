const rootOnly=['staff','staff_update','staff_password','banner','logo','promo_image','cafe_image','gallery_1','gallery_2','gallery_3','branch_hours','content_save','content_image_remove','branch','setting','promo','room','branch_update','promo_toggle'];
const operations=['checkin','checkout','extend','balance','item','walkin'];
const management=['refund','state','menu','menu_update','expense','cancel','room_active',...operations];
export function canAdminAct(role:string,action:string):boolean {
 if(rootOnly.includes(action))return role==='superadmin';
 if(role==='superadmin'||role==='manager')return management.includes(action);
 if(role==='receptionist'||role==='cashier')return operations.includes(action);
 return (role==='roomstaff'&&action==='state')||(role==='fnb'&&action==='item');
}
export function validReportDate(value:string):boolean {
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const d=new Date(value+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===value;
}
