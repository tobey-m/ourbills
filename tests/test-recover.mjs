import assert from 'node:assert/strict';
import {parseScans,refToken,shortcutURL} from '../recover-core.mjs';
const kt=`Krungthai
จ่ายบิลสำเร็จ
รหัสอ้างอิง TESTABC12345
จาก
นาย ตัวอย่าง
กรุงไทย
XXX-X-XX000-0
ไปยัง
SAMPLE RESTAURANT
(0123456789012)
รหัสร้านค้า
00000
จำนวนเงิน
ค่าธรรมเนียม
วันที่ทำรายการ
1,040.00 บาท
0.00 บาท
26 ธ.ค. 2569 - 20:00`;
const bb=`Bangkok Bank
รายการสำเร็จ
26 S.n. 69,12:32
จำนวนเงิน
508.00 THB
จาก
นาย Example
613-0-xXX000
ธนาคารกรุงเทพ
ไปที่
SAMPLE
FOUNDATION
Biller ID:000000000000000
ค่าธรรมเนียม 0.00 THB
เลขที่อ้างอิง
11111111111111111
สแกนเพื่อตรวจสอบ`;
const [a,b]=parseScans(kt+'===BILL==='+bb);
console.log(a,b);
assert.equal(a.amount,104000);assert.equal(a.date,'2026-12-26');assert.equal(a.payee,'SAMPLE RESTAURANT');assert.equal(a.ref,'TESTABC12345');
assert.equal(b.amount,50800);assert.equal(b.date,'2026-12-26');assert.equal(b.uncertain,true);assert.equal(b.ref,'11111111111111111');
assert.equal(parseScans('จำนวนเงิน\n0.00 บาท')[0].amount,0);
assert.equal(parseScans('unreadable')[0].amount,null);
assert.equal(parseScans(kt.replace('26 ธ.ค.','31 พ.ย.'))[0].date,'');
assert.equal(parseScans(kt.replace('26 ธ.ค.','26 เม.ย.'))[0].date,'2026-04-26');
assert.equal(await refToken('TESTABC12345'),await refToken('TESTABC12345'));assert.notEqual(await refToken('TESTABC12345'),await refToken('TESTABC12346'));
assert.ok(!shortcutURL('2026-12-01','2026-12-28',500).includes('TESTABC12345'));
console.log('Recover tests passed');
