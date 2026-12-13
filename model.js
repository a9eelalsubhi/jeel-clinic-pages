export const stages=['المتوسط','الثانوي','Grade','الابتدائي','أخرى']
export const grades=['الأول','الثاني','الثالث','الرابع','الخامس','السادس']
export const categories=['وعكة صحية','إصابة','متابعة','دواء دوري','فحص','أخرى']
export const outcomes=['تحت الملاحظة','عاد للفصل','استلام ولي الأمر','إحالة طبية','نقل بالإسعاف','أخرى']
export const contacts=['لم يتم التواصل','تم إبلاغ ولي الأمر','لم يرد','حضر ولي الأمر']
export const clean=s=>String(s||'').normalize('NFKC').trim().replace(/[٠-٩]/g,n=>'٠١٢٣٤٥٦٧٨٩'.indexOf(n))
export const norm=s=>clean(s).toLowerCase().replace(/[\sـً-ٟ]/g,'').replace(/[آأإ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
export const classroom=s=>s.stage==='Grade'?'Grade '+s.grade+' '+s.section:s.grade+' '+s.stage+' / '+s.section
export const dateKey=(d=new Date())=>new Date(+d+10800000).toISOString().slice(0,10)
export const timeNow=()=>new Date(Date.now()+10800000).toISOString().slice(11,16)
export const sorted=arr=>[...arr].sort((a,b)=>(b.date+b.time+b.created).localeCompare(a.date+a.time+a.created))
export const waiting=v=>v.follow&&!v.done
export const must=(ok,msg)=>{if(!ok)throw new Error(msg)}
const validDate=x=>/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x
export function record(db,action,id=''){
 db.log.unshift({at:new Date().toISOString(),action,id})
 db.version++
}
export function mutate(db,{op,data:d,version}){
 must(db.version===version,'تغيّرت البيانات في نافذة أخرى. حدّث الصفحة ثم حاول مجددًا.')
 const fields=(names,len=1000)=>Object.fromEntries(names.split(' ').map(k=>{
  const value=String(d[k]??'').trim()
  must(value.length<=len,'أحد الحقول يتجاوز '+len+' حرفًا')
  return [k,value]
 }))
 const student=db.students.find(s=>s.id===d.student)
 const visit=db.visits.find(v=>v.id===d.id)
 const now=new Date().toISOString()
 if(op==='student'){
  const old=db.students.find(s=>s.id===d.id)
  must(!d.id||old,'الملف غير موجود')
  const s={...fields('name alt stage grade section phone guardian',100),...fields('allergy chronic medication notes')}
  must(s.name.length>=3&&stages.includes(s.stage)&&s.grade&&s.section,'أكمل الاسم والمرحلة والصف والشعبة')
  s.phone=clean(s.phone).replace(/[ -]/g,'')
  must(!s.phone||/^\+?\d{8,15}$/.test(s.phone),'تحقق من رقم التواصل')
  must(!db.students.some(p=>p!==old&&norm(p.name)===norm(s.name)&&classroom(s)===classroom(p)),'يوجد طالب بنفس الاسم والشعبة. راجع ملفه أولًا.')
  const id=old?.id||'S'+String(db.students.length+1).padStart(4,'0')
  if(old) Object.assign(old,s)
  else db.students.push({...s,id,source:'إضافة يدوية'})
  record(db,old?'تعديل ملف':'إضافة طالب',id)
 }else if(op==='visit'){
  must(student&&(!d.id||visit?.student===student.id),'تعذر تحديد الطالب')
  const v={...fields('student date time category outcome contact follow temp pulse oxygen pressure',50),...fields('reason findings action medicine notes',1500)}
  must(categories.includes(v.category)&&outcomes.includes(v.outcome)&&contacts.includes(v.contact)&&v.reason&&v.action,'أكمل سبب الزيارة والإجراء والنتيجة')
  must(validDate(v.date)&&v.date<=dateKey()&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v.time),'تحقق من وقت الزيارة وتاريخها')
  must(!v.follow||(validDate(v.follow)&&v.follow>=v.date),'موعد المتابعة يسبق الزيارة')
  for(const k of ['temp','pulse','oxygen']){
   v[k]=clean(v[k]).replace('٫','.')
   must(!v[k]||(/^\d{1,3}(\.\d)?$/.test(v[k])&&(k!=='oxygen'||Number(v[k])<=100)),'تحقق من القياسات المدخلة')
  }
  if(visit){
   must(!visit.done||visit.follow===v.follow,'أعد فتح المتابعة قبل تغيير موعدها')
   visit.history.push({...visit,history:undefined})
   Object.assign(visit,v,{updated:now})
  }else db.visits.push({...v,id:'V'+String(db.visits.length+1).padStart(5,'0'),history:[],created:now})
  record(db,visit?'تعديل زيارة':'تسجيل زيارة',visit?.id||db.visits.at(-1).id)
 }else if(op==='done'){
  must(visit?.follow,'لا توجد متابعة')
  visit.done=visit.done?'':now
  record(db,visit.done?'إنهاء متابعة':'إعادة فتح متابعة',visit.id)
 }else if(op==='doctor'){
  const {doctor}=fields('doctor',70)
  must(doctor.length>=2,'أدخل اسم الطبيب')
  db.doctor=doctor
  record(db,'تعديل اسم الطبيب')
 }else throw new Error('طلب غير معروف')
 return db
}
