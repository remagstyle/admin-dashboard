window.setupSeason=({db,doc,getDoc,setDoc,authorized})=>{
 const opener=document.createElement('button')
 opener.id='season-open'
 opener.textContent='Christmas edition'
 document.getElementById('collection-nav').after(opener)
 const dialog=document.createElement('dialog')
 dialog.id='season-dialog'
 dialog.setAttribute('aria-labelledby','season-heading')
 dialog.innerHTML=`<form id="season-form">
  <header><h2 id="season-heading">Christmas edition</h2><button id="season-close" type="button" aria-label="Close Christmas settings">×</button></header>
  <label><input type="checkbox" name="enabled"> Enable Christmas mode</label>
  <fieldset><legend>Schedule in Accra time (GMT)</legend>
   <div class="season-dates"><label>Start<input type="datetime-local" name="start"></label><label>End<input type="datetime-local" name="end"></label></div>
   <p>Leave both blank for manual control. For a schedule, enter both dates and enable Christmas mode.</p>
  </fieldset>
  <label>Announcement<input type="text" maxlength="100" name="banner" required></label>
  <label>Collection heading<input type="text" maxlength="48" name="title" required></label>
  <fieldset><legend>Featured designs</legend><div id="season-pieces"></div></fieldset>
  <label><input type="checkbox" name="decor"> Show ornaments and gift box</label>
  <label>Snow<select name="snow"><option value="0">Off</option><option value="1">Light</option><option value="2">Medium</option><option value="3">Full</option></select></label>
  <p id="season-feedback" role="status"></p>
  <footer><button type="button" id="season-preview">Preview Christmas ↗</button><button id="season-save">Save settings</button></footer>
 </form>`
 document.body.append(dialog)
 const form=dialog.querySelector('form'),field=n=>form.elements.namedItem(n)
 const status=document.getElementById('season-feedback')
 const local=['localhost','127.0.0.1'].includes(location.hostname)
 const key='remag-winter'
 const designs={noir:'Black lace',emerald:'Emerald velvet',scarlet:'Scarlet satin',champagne:'Champagne bridal',evening:'Evening silhouette',guest:'Wedding guest'}
 const defaults={enabled:false,decor:true,start:'',end:'',snow:2,banner:'Christmas at REMAGSTYLE',title:'The Christmas edit',pieces:Object.keys(designs)}
 const boxes=Object.entries(designs).map(([value,name])=>{
   const label=document.createElement('label'),box=document.createElement('input')
   Object.assign(box,{type:'checkbox',value})
   label.append(box,' '+name)
   document.getElementById('season-pieces').append(label)
   return box
 })
 const save=document.getElementById('season-save')
 const preview=document.getElementById('season-preview')
 const ref=()=>doc(db,'seasonal','christmas')
 let version=0
 opener.onclick=async()=>{
   if(!local&&!authorized())return
   const ticket=++version
   dialog.showModal()
   status.textContent='Loading settings…'
   save.disabled=preview.disabled=true
   try{
     const data=local?JSON.parse(localStorage.getItem(key)):(await getDoc(ref())).data()
     if(ticket!==version)return
     const settings={...defaults,...data}
     for(const n of ['start','end','banner','title','snow'])field(n).value=settings[n]
     for(const n of ['decor','enabled'])field(n).checked=settings[n]
     boxes.forEach(box=>box.checked=settings.pieces.includes(box.value))
     status.textContent=local?'Local preview only. Changes stay in this browser.':'Preview shows the design regardless of the schedule.'
     save.disabled=preview.disabled=false
   }catch{status.textContent='Settings unavailable. Check your connection and Firestore permissions.'}
 }
 document.getElementById('season-close').onclick=()=>dialog.close()
 dialog.onclose=()=>version++
 function read(){
   if(!form.reportValidity())return
   const v={pieces:boxes.filter(b=>b.checked).map(b=>b.value)}
   for(const n of ['start','end','banner','title'])v[n]=field(n).value.trim()
   for(const n of ['enabled','decor'])v[n]=field(n).checked
   v.snow=Number(field('snow').value)
   if(!v.banner||!v.title){status.textContent='Enter an announcement and collection heading.';return}
   if(!v.pieces.length){status.textContent='Choose at least one design.';return}
   if((v.start||v.end)&&(!v.start||!v.end||v.start>=v.end)){status.textContent='Use a start and a later end, or clear both dates.';return}
   return v
 }
 preview.onclick=()=>{
   const v=read()
   if(v)window.open((local?'/index.html':'https://remag.style/')+'?christmas=preview#'+encodeURIComponent(JSON.stringify(v)),'_blank','noopener,noreferrer')
 }
 async function persist(e){
   e.preventDefault()
   const v=read()
   if(!v||save.disabled||(!local&&!authorized()))return
   save.disabled=true
   try{
     if(local)localStorage.setItem(key,JSON.stringify(v))
     else await setDoc(ref(),v)
     status.textContent=local?'Saved locally. Open the storefront on this port to check the schedule.':'Christmas settings saved.'
   }catch{status.textContent='Could not save. Check your permissions and retry.'}
   finally{save.disabled=false}
 }
 form.onsubmit=persist
 if(local)save.onclick=persist
 return ()=>dialog.close()
}
