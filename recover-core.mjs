import {amountCents} from './shared-core.mjs';
const months={'ม.ค.':1,'ก.พ.':2,'มี.ค.':3,'เม.ย.':4,'พ.ค.':5,'มิ.ย.':6,'ก.ค.':7,'ส.ค.':8,'ก.ย.':9,'ต.ค.':10,'พ.ย.':11,'ธ.ค.':12,'s.a.':12,'s.n.':12};
function readDate(text){
  const m=text.match(/(?:^|\s)(\d{1,2})\s+([\p{L}\p{M}.]+)\s*(\d{4}|\d{2})(?=\s|,|-|$)/imu);
  if(!m)return {date:'',uncertain:true};
  const mon=months[m[2].toLowerCase()],y0=Number(m[3]),y=y0<100?2500+y0-543:y0>2400?y0-543:y0,d=Number(m[1]);
  if(!mon||y<2000||y>2100)return {date:'',uncertain:true};
  const date=[y,String(mon).padStart(2,'0'),String(d).padStart(2,'0')].join('-');
  const parsed=new Date(date+'T00:00:00Z');
  return !isNaN(parsed)&&parsed.toISOString().slice(0,10)===date?{date,uncertain:/^[a-z]/i.test(m[2])}:{date:'',uncertain:true};
}
function readAmount(lines){
  const idx=lines.findIndex(l=>/^จำนวนเงิน\s*(?:[:：])?/.test(l));
  if(idx<0)return null;
  for(const line of lines.slice(idx,idx+6)){
    const m=line.match(/(?:^|\s)(\d[\d,]*\.\d{2})\s*(บาท|THB)/i);
    if(m){try{return amountCents(m[1])}catch{return null}}
  }
  return null;
}
function readPayee(lines){
  let i=lines.findIndex(l=>/^(ไปยัง|ไปที่)\s*$/.test(l));
  if(i<0)return '';
  const look=lines.slice(i+1,i+12).filter(l=>!/^(จาก|ไปที่|ไปยัง|จำนวนเงิน|ค่าธรรมเนียม|วันที่ทำรายการ|พร้อมเพย์|ธนาคารกรุงเทพ|กรุงไทย|ธนาคารเกียรตินาคินภัทร|e|d)$/i.test(l)&&!/^[\dXx*\-(). ]+$/.test(l)&&!/^(?:รหัส|เลข|Biller ID|หมายเลข|สแกน)/i.test(l));
  if(look[0]&&/^\(KTC\)$/i.test(look[0]))return 'KTC';
  const person=look.filter(l=>/^(นาย|นาง|น\.ส\.|นางสาว)\s/.test(l));
  if(person.length>1)return person.at(-1);
  if(/Bangkok Bank/i.test(lines.join('\n'))&&person.length===1&&i<lines.findIndex(l=>/^จาก$/.test(l))+2)return '';
  if(/Bangkok Bank/i.test(lines.join('\n'))&&person.length===1&&look[0]===person[0]&&look.length>1)return look.slice(1,3).filter(l=>!/^(THB|SS)$/i.test(l)).join(' ').slice(0,120);
  if(look[0]&&look[1]&&/^[A-Z][A-Z &.'()-]+$/.test(look[0])&&/^[A-Z][A-Z &.'()-]{3,}$/.test(look[1]))return look.slice(0,2).join(' ').slice(0,120);
  return (look[0]||'').slice(0,120);
}
export function receiptRef(text){
  const m=text.match(/(?:^|\n)\s*(?:รหัสอ้างอิง|เลขที่อ้างอิง)\s*[:：]?\s*([a-z0-9]{8,60})\s*(?=\n|$)/i);
  return m?.[1]?.toUpperCase()||'';
}
export async function refToken(ref){
  if(!ref||!globalThis.crypto?.subtle)return '';
  const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ref));
  return 'OBSCAN:'+Array.from(new Uint8Array(b).slice(0,12),x=>x.toString(16).padStart(2,'0')).join('');
}
export function parseScans(text){
  return String(text||'').split(/===BILL===/).map(x=>x.trim()).filter(Boolean).map((raw,index)=>{
    const lines=raw.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
    const {date,uncertain}=readDate(raw);
    const amount=readAmount(lines),payee=readPayee(lines),ref=receiptRef(raw);
    const bank=/Bangkok Bank/i.test(raw)?'Bangkok Bank':/Krungthai|กรุงไทย/i.test(raw)?'Krungthai':'ไม่ทราบธนาคาร';
    const likelyPersonal=/\bKTC\b|KRUNGTHAI CARD PUBLIC|บริษัท บัตรกรุงไทย|บาร์เบอร์|barber/i.test(payee);
    return {index,date,uncertain,amount,payee,bank,ref,likelyPersonal};
  });
}
export function shortcutURL(start,end,min){return 'shortcuts://run-shortcut?name='+encodeURIComponent('OurBills Scanner')+'&input=text&text='+encodeURIComponent([start,end,min].join('|'))}
