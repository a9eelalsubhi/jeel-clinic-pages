import {stages,grades,categories,outcomes,contacts,norm,classroom,dateKey,timeNow,sorted,waiting,mutate} from './model.js'
const $=s=>document.querySelector(s),app=$('#app'),modal=$('#modal'),title='عيادة مدارس جيل الإبداع'
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=(name,size=19)=>`<svg width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name].map(([tag,attrs])=>'<'+tag+' '+Object.entries(attrs).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')}</svg>`
const btn=(act,label,ic='',cl='',extra='')=>`<button type="button" class="${cl}" data-act="${esc(act)}" ${extra}>${ic?icon(ic):''}${esc(label)}</button>`
const ib=(act,label,ic)=>btn(act,'',ic,'square',`aria-label="${label}" title="${label}"`)
const primary=(name,ic='Check')=>`<button type="submit" class="primary">${icon(ic)}${name}</button>`
const schoolLogo='<img class="school-logo" src="./jeel.png" width="64" height="60" alt="مدارس جيل الإبداع">'
const derhumLogo='<div class="derhum-logo"><img class="colored" src="./derhum.png" alt="جمعية درهم وقاية"><img class="inverse" src="./derhum-white.png" alt="جمعية درهم وقاية"></div>'
const brand=`<div class="brand">${schoolLogo}<span>عيادة مدارس<strong>جيل الإبداع</strong></span></div>`
function themeButton(){
 const label=clinicTheme.dark?'الوضع الفاتح':'الوضع الليلي'
 return `<button class="square theme-switch" type="button" data-act="theme" aria-label="${label}" title="${label}">${icon('Moon',20)}${icon('Sun',20)}</button>`
}
function appearance(){
 const choices=[['system','حسب إعداد الجهاز'],['light','الوضع الفاتح'],['dark','الوضع الليلي']]
 return `<label>مظهر العيادة<select id="appearance">${choices.map(([k,v])=>`<option value="${k}" ${clinicTheme.preference===k?'selected':''}>${v}</option>`).join('')}</select></label>`
}
document.addEventListener('change',e=>{if(e.target.id==='appearance')clinicTheme.set(e.target.value)})
const inp=(name,label,value='',type='text',attrs='',cl='')=>`<label class="${cl}">${label}<input type="${type}" name="${name}" value="${esc(value)}" ${attrs}></label>`
const area=(name,label,value='',required=false)=>`<label>${label}<textarea rows="2" maxlength="${['notes','allergy','chronic','medication'].includes(name)?1000:1500}" name="${name}" ${required?'required':''}>${esc(value)}</textarea></label>`
const opt=(ls,val)=>ls.map(x=>`<option ${x===val?'selected':''}>${esc(x)}</option>`).join('')
const sel=(name,label,ls,val)=>`<label>${label}<select name="${name}">${opt(ls,val)}</select></label>`
const formatDate=(date,long=false)=>new Intl.DateTimeFormat('ar-EG-u-nu-latn',{day:'numeric',month:'long',...(long?{weekday:'long',year:'numeric'}:{}),timeZone:'Asia/Riyadh'}).format(new Date(date+'T12:00Z'))
const fmt=t=>`${Number(t.slice(0,2))%12||12}:${t.slice(3,5)} ${+t.slice(0,2)<12?'ص':'م'}`
const empty=(msg,ic='ClipboardList',act='')=>`<div class="empty">${icon(ic,32)}<span>${msg}</span>${act}</div>`
const err='<p class="err" role="alert"></p>'
const pages={home:['الرئيسية','LayoutDashboard'],students:['ملفات الطلاب','UsersRound'],visits:['سجل الزيارات','ClipboardList'],follow:['المتابعات','CalendarClock'],report:['التقارير','ChartColumn'],settings:['الإعدادات','Settings']}
let db,demo=false,ready=false,page='home',studentId='',prev='students',filter={},pg=1,sessionTime=Date.now(),noticeTimeout,lastPing=0,saving=false
const find=id=>db.students.find(s=>s.id===id)
const visits=()=>sorted(db.visits)
const pending=()=>visits().filter(waiting).sort((a,b)=>a.follow.localeCompare(b.follow))
const search=(s,q)=>{
 const key=norm(q).replace(/[+()-]/g,'')
 return norm(searchKey(s)).includes(key)||!!(s.phone&&norm(s.phone).replace(/^\+?966/,'0').includes(key))||!!(s.phone&&key.startsWith('966')&&norm(s.phone).replace(/^0/,'966').includes(key))
}
const searchKey=s=>[s.name,s.alt,s.id,s.phone].join(' ')
function notify(msg){clearTimeout(noticeTimeout);$('#toast').textContent=msg;noticeTimeout=setTimeout(()=>$('#toast').textContent='',3600)}
function auth(){
 app.innerHTML=`<main class="gate"><div class="gateForm"><div><div class="gate-heading"><div class="logos">${schoolLogo}${derhumLogo}</div>${themeButton()}</div><div class="mobile-name">${title}</div><h1>تجربة العيادة المدرسية</h1>
 <p>استكشف ملفات الطلاب وسجّل زيارة وتابع الحالة واطبع إفادة باستخدام بيانات افتراضية.</p>
 ${btn('demo','بدء التجربة','ArrowLeft','primary wide start-demo')}
 <small class="preview-note">هذه نسخة عامة للتجربة فقط. لا تُدخل بيانات طلاب حقيقية. تُمسح التغييرات عند إنهاء التجربة أو تحديث الصفحة.</small>
 </div></div><div class="cover"><div><img src="./clinic.svg" alt=""><h2>عيادة مدارس جيل الإبداع</h2><p>ملفات الطلاب وزياراتهم ومواعيد المتابعة في مكان واحد</p></div><span>${icon('ShieldCheck')} لا تتصل هذه التجربة بسجلات المدرسة</span></div></main>`
}
function trial(){
 demo=true
 const names=['عمر خالد النجار','راشد أحمد الحربي','خالد علي الزهراني','يزن ماجد القحطاني','فيصل عبدالله السالم','أنس محمد العلي','سعد يوسف الأحمد','بدر سعود العمري','حسام ياسر البدر','سلمان حاتم العتيبي','علي إياد حسن','فهد طارق عادل']
 const students=names.map((name,i)=>({id:'S'+String(i+1).padStart(4,'0'),name,stage:stages[i%3],grade:i%3===2?String(i%5+5):grades[i%2],section:i%3===2?'A':'1',allergy:i===2?'حساسية من الفول السوداني':'',source:'تجريبي'}))
 const reasons=['صداع','كدمة في الركبة','متابعة سابقة','دواء موصوف','فحص دوري','إجهاد']
 const day=i=>dateKey(new Date(Date.now()+86400000*i))
 const vs=[0,0,0,0,0,0,-1,-1,-2,-2,-2,-3,-4,-4,-4,-4,-6,-6].map((j,i)=>({id:'V'+(i+1),student:students[i%12].id,date:day(j),time:['11:25','10:40','10:12','09:50','09:12','08:35'][i%6],category:categories[i%6],reason:reasons[i%6],action:'إجراء تجريبي',contact:contacts[i%2],outcome:outcomes[[0,2,1,1,1,1][i%6]],follow:({0:day(0),1:day(1),6:day(0),9:day(-1),4:day(3)})[i]||'',created:new Date().toISOString(),history:[]}))
 db={students,visits:vs,doctor:'طبيب المدرسة',log:[],version:0}
 go('home')
}
function go(dest,id='',f={}){
 if(dest==='profile'&&page!=='profile')prev=page
 page=dest
 studentId=id
 filter=f
 pg=1
 render()
 window.scrollTo(0,0)
}
const visitBtn=(id='',txt='تسجيل زيارة')=>btn('new:'+id,txt,'Plus','primary')
const studentBtn=()=>btn('student','إضافة طالب','UserRoundPlus','outline')
function render(){
 const due=pending().filter(v=>v.follow<=dateKey()).length
 const active=page==='profile'?'students':page
 app.innerHTML=`<div class="layout">
 <aside>${brand}<nav>${Object.entries(pages).map(([k,[label,ic]])=>`${k==='settings'?'<hr>':''}<button data-act="go:${k}" class="${k===active?'active':''}">${icon(ic,21)}${label}${k==='follow'&&due?'<b>'+due+'</b>':''}</button>`).join('')}</nav>
 <div class="account">${derhumLogo}<div class="person"><i>${icon('Stethoscope',22)}</i><div><strong>${esc(db.doctor)}</strong><small>${demo?'حساب تجريبي':'طبيب المدرسة'}</small></div></div>${btn('logout',demo?'إنهاء التجربة':'قفل العيادة',demo?'LogOut':'LockKeyhole','outline wide')}</div></aside>
 <button class="veil" data-act="menu" aria-label="إغلاق القائمة"></button>
 <div class="workspace"><header>${ib('menu','القائمة','Menu')}<div class="global">${btn('search','البحث عن طالب…','Search','wide')}<kbd>Ctrl K</kbd></div><div class="today">${icon('CalendarDays')}${formatDate(dateKey(),true)}</div>${themeButton()}${ib('go:follow','المتابعات المستحقة','Bell')}${ib('logout',demo?'إنهاء التجربة':'قفل العيادة',demo?'LogOut':'LockKeyhole')}</header>
 ${demo?`<div class="trial">تجربة مؤقتة · لا تُدخل بيانات حقيقية ${btn('logout','إنهاء التجربة','','link')}</div>`:''}
 <main class="canvas"><div class="heading"><div>${page==='profile'?btn('go:'+prev,pages[prev][0],'ArrowRight','link'):''}<h1>${page==='profile'?'ملف الطالب':page==='home'?'العيادة اليوم':pages[page][0]}</h1></div><div class="actions">${page==='students'?studentBtn():page==='profile'?btn('student:'+studentId,'تعديل الملف','Pencil','outline'):''}${['home','profile','visits','follow'].includes(page)?visitBtn(studentId):''}</div></div>
 <div id="content"></div></main></div></div>`
 $('#content').innerHTML=({home,students:directory,visits:registry,follow:followPage,profile,settings,report:reportPage})[page]()
 if($('#results'))results()
}
const avatar=s=>`<i class="avatar a${Number(s.id.slice(1))%5}">${esc(s.name.split(/\s+/).slice(0,2).map(x=>x[0]).join(' '))}</i>`
const person=s=>`<div class="person">${avatar(s)}<div><strong>${esc(s.name)}</strong><small>${esc(classroom(s))} · <bdi>${s.id}</bdi></small></div></div>`
const linkAll=k=>btn('go:'+k,'عرض الكل','ChevronLeft','link rev')
const head=(label,action='')=>`<div class="row"><h2>${label}</h2>${action}</div>`
const tag=v=>`<span class="tag ${v.outcome===outcomes[0]?'amber':v.outcome===outcomes[1]?'green':v.outcome===outcomes[4]?'red':''}">${esc(v.outcome)}</span>`
const visitRows=(vs,today=false)=>vs.length?vs.map(v=>`<button class="entry" data-act="view:${v.id}">${person(find(v.student))}<span class="reason">${esc(v.reason)}</span>${tag(v)}<small>${today?'':v.date+' · '}${fmt(v.time)}</small>${icon('ChevronLeft',16)}</button>`).join(''):empty(today?'لم تُسجّل أي زيارة اليوم.':'لا توجد زيارات مطابقة.','ClipboardList',today?btn('new','تسجيل أول زيارة','Plus','link'):'')
function followRows(list){
 return list.length?list.map(v=>`<div class="followLine"><button class="simple" data-act="view:${v.id}"><div><strong>${esc(find(v.student).name)}</strong><small>${esc(v.reason)}</small></div><span class="${!v.done&&v.follow<dateKey()?'late':''}">${v.follow===dateKey()?'اليوم':formatDate(v.follow)}</span></button>${ib('done:'+v.id,v.done?'إعادة فتح المتابعة':'إنهاء المتابعة',v.done?'Undo2':'CircleCheck')}</div>`).join(''):empty('لا توجد متابعات في هذه القائمة.','CalendarCheck')
}
const stats=arr=>`<div class="stats">${arr.map(([label,n,to])=>`<${to?'button data-act="'+to+'"':'div'}><span>${label}</span><b>${n}</b>${to?icon('ArrowUpLeft',16):''}</${to?'button':'div'}>`).join('')}</div>`
function home(){
 const today=visits().filter(v=>v.date===dateKey()),todo=pending()
 const watch=visits().filter(v=>v.outcome===outcomes[0])
 const counts=stages.map(k=>[k,db.students.filter(s=>s.stage===k)]).filter(([,a])=>a.length)
 const cls=new Set(db.students.map(classroom))
 return `${stats([['زيارات اليوم',today.length,'today'],['تحت الملاحظة',watch.length,'watch'],['متابعات مستحقة',todo.filter(v=>v.follow<=dateKey()).length,'due'],['إجمالي الطلاب',db.students.length,'go:students']])}
 <div class="columns"><section>${head('آخر زيارات اليوم',linkAll('visits'))}${visitRows(today.slice(0,5),true)}</section>
 <section>${head('مواعيد المتابعة',linkAll('follow'))}${followRows(todo.slice(0,5))}</section></div>
 <div class="columns"><section>${head('دليل الفصول',linkAll('students'))}<small>${db.students.length} طالبًا موزعين على ${cls.size} شعبة</small>
 <div class="bars">${counts.map(([k,a])=>`<button data-act="stage:${k}"><span>${k}</span><div><i style="width:${100*a.length/db.students.length}%"></i></div><b>${a.length}</b></button>`).join('')}</div></section>
 <section class="quick">${head('وصول سريع')}${btn('search','فتح ملف طالب','FolderHeart')}${btn('student','إضافة طالب','UserRoundPlus')}${btn('go:report','تقرير الزيارات','ChartColumn')}</section></div>`
}

function searchBox(name='q',hint='ابحث بالاسم أو رقم الملف أو الجوال'){
 return `<span class="inputbox search">${icon('Search')}<input aria-label="${hint}" name="${name}" placeholder="${hint}" value="${esc(name==='q'?filter.q:'')}" autocomplete="off"></span>`
}
const chooser=(k,label,ls)=>`<select aria-label="${label}" name="${k}"><option value="">${label}</option>${opt(ls,filter[k])}</select>`
const filters=body=>`<section><div id="filters">${body}${ib('reset','مسح الفلاتر','RefreshCw')}</div><div id="results"></div></section>`
const distinct=ls=>[...new Set(ls)].sort((a,b)=>a.localeCompare(b,'ar',{numeric:true}))
function directory(){
 const cl=db.students.filter(s=>!filter.stage||s.stage===filter.stage)
 return filters(searchBox()+chooser('stage','كل المراحل',distinct(db.students.map(s=>s.stage)))+chooser('class','كل الفصول',distinct(cl.map(classroom)))+chooser('health','كل الملفات',['حساسية مسجّلة','أمراض مزمنة','دون رقم تواصل']))
}
const dates=()=>inp('from','من تاريخ',filter.from,'date')+inp('to','إلى تاريخ',filter.to,'date')
function registry(){
 return filters(searchBox()+chooser('category','كل التصنيفات',categories)+chooser('outcome','جميع النتائج',outcomes)+dates())
}
function followPage(){return filters(searchBox()+chooser('state','كل المتابعات',['مستحقة','قادمة','مفتوحة','مكتملة']))}
function filteredVisits(){
 return visits().filter(v=>{
 const s=find(v.student)
 return (!filter.q||search(s,filter.q)||norm(v.reason).includes(norm(filter.q)))&&(!filter.from||v.date>=filter.from)&&(!filter.to||v.date<=filter.to)&&(!filter.category||v.category===filter.category)&&(!filter.outcome||v.outcome===filter.outcome)&&(!filter.stage||s.stage===filter.stage)&&(!filter.class||classroom(s)===filter.class)
 })
}
function results(){
 let arr,draw
 if(page==='students'){
  arr=db.students.filter(s=>search(s,filter.q)&&(!filter.stage||s.stage===filter.stage)&&(!filter.class||classroom(s)===filter.class)&&(!filter.health||({'حساسية مسجّلة':s.allergy,'أمراض مزمنة':s.chronic,'دون رقم تواصل':!s.phone})[filter.health])).sort((a,b)=>a.name.localeCompare(b.name,'ar'))
  draw=list=>list.map(s=>`<div class="studentRow"><button class="simple" data-act="profile:${s.id}">${person(s)}${s.allergy||s.chronic?'<span class="tag amber">تنبيه صحي</span>':''}${icon('ChevronLeft',17)}</button>${visitBtn(s.id,'زيارة')}</div>`).join('')||empty('لم نعثر على طالب بهذه البيانات.','Search')
 }else if(page==='follow'){
  arr=visits().filter(v=>v.follow&&search(find(v.student),filter.q)&&(!filter.state||({'مستحقة':!v.done&&v.follow<=dateKey(),'قادمة':!v.done&&v.follow>dateKey(),'مفتوحة':!v.done,'مكتملة':v.done})[filter.state])).sort((a,b)=>Number(!!a.done)-Number(!!b.done)||a.follow.localeCompare(b.follow))
  draw=ls=>ls.map(v=>`<div class="studentRow"><button class="simple" data-act="view:${v.id}">${person(find(v.student))}<span class="reason">${esc(v.reason)}</span><span class="tag ${v.done?'green':v.follow<=dateKey()?'amber':''}">${v.done?'مكتملة':v.follow===dateKey()?'اليوم':v.follow<dateKey()?'متأخرة':'قادمة'}</span><bdi>${v.follow}</bdi></button>${btn('done:'+v.id,v.done?'إعادة فتح':'إنهاء',v.done?'Undo2':'Check','outline')}</div>`).join('')||empty('لا توجد متابعات مطابقة.','CalendarCheck')
 }else{
  if(filter.from&&filter.to&&filter.from>filter.to){$('#results').innerHTML=empty('تاريخ البداية بعد تاريخ النهاية.','CircleAlert');return}
  arr=filteredVisits()
  if(page==='report')return reportResults(arr)
  draw=ls=>visitRows(ls)
 }
 const last=Math.ceil(arr.length/14)||1
 pg=Math.min(last,Math.max(pg,1))
 $('#results').innerHTML=`<div class="pager"><small>عدد النتائج ${arr.length}</small>${last>1?`<div>${btn('back','','ChevronRight','square','aria-label="السابق" '+(pg===1?'disabled':''))}${pg} من ${last}${btn('next','','ChevronLeft','square','aria-label="التالي" '+(pg===last?'disabled':''))}</div>`:''}</div>${draw(arr.slice((pg-1)*14,pg*14))}`
}
function details(ls){
 return `<dl>${ls.map(([k,v])=>`<div><dt>${k}</dt><dd dir="auto">${esc(v)||'—'}</dd></div>`).join('')}</dl>`
}
const alerts=s=>[s.allergy,s.chronic,s.medication].some(Boolean)?`<div class="alert">${icon('CircleAlert')}<div>${[['الحساسية',s.allergy],['أمراض مزمنة',s.chronic],['أدوية مستمرة',s.medication]].filter(x=>x[1]).map(x=>'<div><b>'+x[0]+'</b> · '+esc(x[1])+'</div>').join('')}</div></div>`:''
function profile(){
 const s=find(studentId),vs=visits().filter(v=>v.student===s.id)
 return `<section>${person(s)}${alerts(s)}${details([['الاسم بالإنجليزية',s.alt],['ولي الأمر',s.guardian],['رقم التواصل',s.phone],['ملاحظات صحية',s.notes],['مصدر الملف',s.source+(s.line?' · '+s.line:'')]])}${!alerts(s)?'<small>لا تتوفر بيانات عن الحساسية أو الأمراض المزمنة أو الأدوية المستمرة.</small>':''}</section>
 <section>${head('سجل الطالب · '+vs.length,btn('fileprint','طباعة السجل','Printer','outline'))}${visitRows(vs)}</section>`
}
function reportPage(){
 return filters(dates()+chooser('stage','كل المراحل',distinct(db.students.map(s=>s.stage)))+chooser('class','كل الفصول',distinct(db.students.filter(s=>!filter.stage||s.stage===filter.stage).map(classroom))))
}
function summary(ls){
 const by=(key,values)=>values.map(t=>[t,ls.filter(v=>v[key]===t).length])
 const chart=(title,data)=>`<div>${head(title)}<div class="bars report">${data.map(([k,n])=>`<div><span>${k}</span><div><i style="width:${n*100/(ls.length||1)}%"></i></div><b>${n}</b></div>`).join('')}</div></div>`
 return stats([['الزيارات',ls.length],['الطلاب المراجعون',new Set(ls.map(x=>x.student)).size],['المتابعات المفتوحة',ls.filter(waiting).length]])+`<div class="charts">${chart('تصنيف الزيارات',by('category',categories))}${chart('نتائج الزيارات',by('outcome',outcomes))}</div>`
}
function reportResults(ls){
 $('#results').innerHTML=`<div class="row report-actions">${btn('month','هذا الشهر','CalendarDays','link')}<div class="actions">${btn('csv','تصدير CSV','Download','outline')}${btn('reportprint','طباعة الملخص','Printer','primary')}</div></div>${summary(ls)}${ls.length?'':empty('لا توجد زيارات ضمن الفترة المحددة.','ChartColumn')}`
}
function settings(){
 return `<div class="columns settings"><section>${head('حساب الطبيب')}${appearance()}<form autocomplete="off" id="doctor" class="stack">${inp('doctor','الاسم في التقارير',db.doctor,'text','required maxlength="70"')}${err}${primary('حفظ الاسم','Save')}</form>
 <hr>${head('الخصوصية والحفظ')}<p>تعمل التجربة ببيانات افتراضية داخل المتصفح. لا تستخدم بيانات حقيقية. تُمسح التغييرات عند الخروج أو تحديث الصفحة، ويُحفظ تفضيل المظهر فقط.</p></section>
 <section>${head('سجل النشاط')}${db.log.slice(0,14).map(l=>`<div class="log"><strong>${esc(l.action)} <bdi>${esc(l.id)}</bdi></strong><small>${new Date(l.at).toLocaleString('ar-EG-u-nu-latn',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Riyadh'})}</small></div>`).join('')||empty('لا توجد عمليات بعد.','History')}</section></div>`
}
function popup(label,body,small=false){
 modal.className=small?'narrow':''
 modal.innerHTML=`<div class="popHead">${head(label,ib('close','إغلاق','X'))}</div><div class="popBody">${body}</div>`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 const first=modal.querySelector('input:not([type=hidden])')
 if(first&&innerWidth>700)first.focus()
}
const form=(id,fields,submit='حفظ',data='')=>`<form autocomplete="off" id="${id}" data-id="${data}" class="stack">${fields}${err}<div class="foot">${primary(submit,'Save')}${btn('close','إلغاء','','outline')}</div></form>`
function studentForm(id){
 const s=find(id)||{}
 popup(id?'تعديل ملف الطالب':'إضافة طالب',form('student',inp('name','اسم الطالب *',s.name,'text','required maxlength="100"')+inp('alt','الاسم بالإنجليزية',s.alt,'text','dir="ltr" maxlength="100"')+
 `<div class="three">${sel('stage','المرحلة',stages,s.stage)}${inp('grade','الصف *',s.grade,'text','required list="grades" maxlength="25" placeholder="الأول"')}<datalist id="grades">${opt([...grades,'5','6','7','8','9'])}</datalist>${inp('section','الشعبة *',s.section,'text','required maxlength="20" placeholder="1"')}</div>
 <div class="two">${inp('guardian','اسم ولي الأمر',s.guardian)}${inp('phone','رقم التواصل',s.phone,'tel','dir="ltr"')}</div>
 <h3>المعلومات الصحية</h3><div class="two">${area('allergy','الحساسية',s.allergy)}${area('chronic','أمراض مزمنة',s.chronic)}${area('medication','أدوية مستمرة',s.medication)}${area('notes','ملاحظات أخرى',s.notes)}</div>`,'حفظ الملف',id))
}
function lookup(action){
 popup(action==='new'?'اختر الطالب لتسجيل الزيارة':'فتح ملف طالب',searchBox('lookup')+`<div id="matches" data-mode="${action}"></div>`,true)
 matches('')
}
function matches(q){
 const el=$('#matches'),matches=db.students.filter(s=>search(s,q))
 el.innerHTML=`<small>${matches.length} نتيجة${matches.length>12?' · تظهر أول 12 نتيجة، اكتب المزيد للتحديد':''}</small>`+matches.slice(0,12).map(s=>`<button class="simple" data-act="${el.dataset.mode}:${s.id}">${person(s)}${icon('ChevronLeft')}</button>`).join('')+(!matches.length?empty('لم نعثر على الطالب.','Search',studentBtn()):'')
}
function visitForm(id,v={}){
 const s=find(id)
 popup(v.id?'تعديل الزيارة':'تسجيل زيارة',form('visit',`<input type="hidden" name="student" value="${id}"><div class="row">${person(s)}<bdi>${esc(s.phone)||'لا يوجد رقم تواصل'}</bdi></div>${alerts(s)}
 <div class="three">${inp('date','التاريخ',v.date||dateKey(),'date',`required max="${dateKey()}"`)}${inp('time','الوقت',v.time||timeNow(),'time','required')}${sel('category','التصنيف',categories,v.category)}</div>
 ${inp('reason','سبب الزيارة *',v.reason,'text','required maxlength="300"')}
 <details ${v.temp||v.pulse||v.pressure||v.oxygen?'open':''}><summary>العلامات الحيوية</summary><div class="four">${[['temp','الحرارة °م'],['pulse','النبض / دقيقة'],['pressure','الضغط mmHg'],['oxygen','الأكسجين %']].map(([k,l])=>inp(k,l,v[k],'text','dir="ltr" maxlength="15"')).join('')}</div></details>
 <div class="two">${area('findings','الفحص والتقييم',v.findings)}${area('action','الإجراء المتخذ *',v.action,true)}${area('medicine','الدواء والجرعة إن وُجد',v.medicine)}${area('notes','ملاحظات الطبيب',v.notes)}</div>
 <div class="three">${sel('outcome','نتيجة الزيارة',outcomes,v.outcome)}${sel('contact','التواصل مع ولي الأمر',contacts,v.contact)}${inp('follow','موعد المتابعة',v.follow,'date',v.done?'readonly':'')}</div>`,'حفظ الزيارة',v.id||''))
 modal.querySelector('[name=reason]').focus({preventScroll:true})
}
const vDetails=v=>details([['تاريخ الزيارة',v.date+' · '+fmt(v.time)],['التصنيف',v.category],['سبب الزيارة',v.reason],['الفحص والتقييم',v.findings],['الحرارة °م',v.temp],['النبض / دقيقة',v.pulse],['الضغط mmHg',v.pressure],['الأكسجين %',v.oxygen],['الإجراء',v.action],['الدواء والجرعة',v.medicine],['النتيجة',v.outcome],['ولي الأمر',v.contact],['ملاحظات',v.notes],['المتابعة',v.follow?(v.follow+(v.done?' · مكتملة':' · مفتوحة')):'']].filter(x=>x[1]))
function view(v){
 const s=find(v.student)
 popup('تفاصيل الزيارة · '+v.id,`<div class="row">${person(s)}${btn('profile:'+s.id,'الملف','FolderHeart','link')}</div>${alerts(s)}${vDetails(v)}
 ${v.history?.length?`<details><summary>قبل التعديل (${v.history.length})</summary>${v.history.map(h=>'<hr>'+vDetails(h)).join('')}</details>`:''}
 <div class="actions">${btn('edit:'+v.id,'تعديل','Pencil','outline')}${btn('note:'+v.id,'إفادة زيارة','Printer','outline')}${btn('print:'+v.id,'طباعة التفاصيل','Printer','outline')}${v.follow?btn('done:'+v.id,v.done?'إعادة فتح':'إنهاء المتابعة','Check','primary'):''}</div>`)
}

function printDoc(label,body){
 $('#print').innerHTML=`<div class="row">${brand}${derhumLogo}</div><h1>${label}${demo?' · بيانات تجريبية':''}</h1>${body}<hr><div class="row"><span>الطبيب · ${esc(db.doctor)}</span><span>التوقيع ــــــــــــــــــــــــــــ</span></div>`
 window.print()
 $('#print').innerHTML=''
}
function download(name,data,type){
 const a=document.createElement('a')
 a.download=name
 a.href=URL.createObjectURL(new Blob([data],{type}))
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function csv(){
 const rows=[['رقم الزيارة','التاريخ','الوقت','رقم الملف','الطالب','الشعبة','التصنيف','النتيجة','متابعة','حالة المتابعة'],...filteredVisits().map(v=>[v.id,v.date,v.time,v.student,find(v.student).name,classroom(find(v.student)),v.category,v.outcome,v.follow,v.follow?v.done?'مكتملة':'مفتوحة':''])]
 const field=v=>'"'+String(v??'').replace(/^\s*[=+\-@\t\r]/,"'$&").replaceAll('"','""')+'"'
 download((demo?'demo-':'')+'visits-'+dateKey()+'.csv','\ufeff'+rows.map(r=>r.map(field).join(',')).join('\r\n'),'text/csv;charset=utf-8')
 modal.close()
}
async function save(op,data){
 const payload={op,data,version:db.version}
 db=mutate(structuredClone(db),payload)
 modal.close()
 if(op==='student')go('profile',data.id||db.students.at(-1).id)
 else if(op==='visit'){render();view(data.id?db.visits.find(v=>v.id===data.id):db.visits.at(-1))}
 else render()
 notify(demo?'تم التحديث في التجربة فقط':'تم الحفظ')
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]')
 if(!b||saving)return
 const [act,id='']=b.dataset.act.split(':')
 const v=db?.visits.find(x=>x.id===id)
 try{
 switch(act){
  case 'demo':return trial()
  case 'reload':return location.reload()
  case 'logout':return location.reload()
  case 'theme':return clinicTheme.set(clinicTheme.dark?'light':'dark')
  case 'menu':return $('.layout').classList.toggle('expanded')
  case 'close':return modal.close()
  case 'go':return go(id,'',id==='follow'?{state:'مفتوحة'}:{})
  case 'stage':return go('students','',{stage:id})
  case 'today':return go('visits','',{from:dateKey(),to:dateKey()})
  case 'watch':return go('visits','',{outcome:outcomes[0]})
  case 'due':return go('follow','',{state:'مستحقة'})
  case 'profile':modal.close();return go('profile',id)
  case 'reset':return go(page)
  case 'month':return go('report','',{...filter,from:dateKey().replace(/\d{2}$/,'01'),to:dateKey()}) // First calendar day
  case 'next':case 'back':pg+=act==='next'?1:-1;results();return window.scrollTo(0,0)
  case 'student':return studentForm(id)
  case 'search':return lookup('profile')
  case 'new':return id?visitForm(id):lookup('new')
  case 'view':return view(v)
  case 'edit':return visitForm(v.student,v)
  case 'done':saving=true;return await save('done',{id})
  case 'fileprint':return printDoc('سجل زيارات الطالب',person(find(studentId))+visits().filter(x=>x.student===studentId).map(x=>'<article><h3>'+x.id+'</h3>'+vDetails(x)+'</article>').join(''))
  case 'note':return printDoc('إفادة مراجعة العيادة',`<p>نفيد بأن الطالب <b>${esc(find(v.student).name)}</b> من فصل <bdi>${esc(classroom(find(v.student)))}</bdi> راجع عيادة المدرسة يوم ${formatDate(v.date,true)} الساعة ${fmt(v.time)}.</p>`)
  case 'print':return printDoc('تقرير زيارة · '+v.id,person(find(v.student))+vDetails(v))
  case 'reportprint':return printDoc('تقرير الزيارات',`<p>${esc(filter.class||filter.stage||'جميع الفصول')} · ${esc(filter.from||'البداية')} — ${esc(filter.to||dateKey())}</p>`+summary(filteredVisits()))
  case 'csv':return popup('تصدير سجل الزيارات',`<p>يتضمن الملف أسماء الطلاب ونتائج الزيارات المحددة. الملف غير مشفّر، احفظه في مكان محمي.</p>${btn('confirmcsv','تنزيل الملف','Download','primary')}`,true)
  case 'confirmcsv':return csv()
 }
 }catch(ex){notify(ex.message)}finally{saving=false}
})
document.addEventListener('input',e=>{
 const el=e.target
 if(el.name==='lookup')matches(el.value)
 if(el.closest('#filters')){
  filter[el.name]=el.value;pg=1
  if(el.name==='stage'){delete filter.class;render()}else results()
 }
})
document.addEventListener('submit',async e=>{
 e.preventDefault()
 if(saving)return
 saving=true
 const f=e.target,id=f.id,data=Object.fromEntries(new FormData(f))
 const submit=f.querySelector('[type=submit]'),before=submit.innerHTML
 const error=f.querySelector('.err')
 error.textContent=''
 submit.disabled=true
 submit.textContent='جارٍ التنفيذ…'
 try{
  await save(id,{...data,id:f.dataset.id||''})
 }catch(ex){error.textContent=ex.message;error.scrollIntoView({block:'nearest'})}
 finally{submit.disabled=false;submit.innerHTML=before;saving=false}
})
document.addEventListener('keydown',e=>{
 if(db&&!modal.open&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();lookup('profile')}
 if(e.key==='Escape')$('.layout')?.classList.remove('expanded')
})
modal.addEventListener('cancel',e=>{if(saving)e.preventDefault()})
modal.addEventListener('close',()=>{if(!modal.open)modal.innerHTML=''})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
auth()
