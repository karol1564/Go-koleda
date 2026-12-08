const $=s=>document.querySelector(s);
$("#menuBtn").addEventListener("click",()=>$("#nav").classList.toggle("open"));
$("#nav").querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>$("#nav").classList.remove("open")));

// Rejony na mapie są przykładowe, nie stanowią oficjalnego podziału parafii.
const map=L.map("map").setView([49.8817,20.0894],14);
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
const zones={
 center:{name:"Centrum Dobczyc",color:"#377fc4",points:[[49.885,20.081],[49.889,20.094],[49.881,20.102],[49.876,20.088]]},
 north:{name:"Północ",color:"#e2aa43",points:[[49.891,20.079],[49.899,20.092],[49.891,20.105],[49.886,20.092]]},
 south:{name:"Południe",color:"#46a47b",points:[[49.880,20.078],[49.882,20.092],[49.872,20.098],[49.870,20.083]]}
};
let polygon;
function showZone(key){const z=zones[key];if(polygon)map.removeLayer(polygon);polygon=L.polygon(z.points,{color:z.color,fillColor:z.color,fillOpacity:.2}).addTo(map);polygon.bindPopup(`<b>${z.name}</b><br>Rejon poglądowy — granice do zatwierdzenia.`);map.fitBounds(polygon.getBounds(),{padding:[18,18]});document.querySelectorAll(".zone-choice").forEach(b=>b.classList.toggle("active",b.dataset.zone===key));}
document.querySelectorAll(".zone-choice").forEach(b=>b.addEventListener("click",()=>showZone(b.dataset.zone)));showZone("center");

// Kalendarz nie zawiera zmyślonych dat kolędy.
let shown=new Date();shown.setDate(1);let selected=new Date();
const months=["Styczeń","Luty","Marzec","Kwiecień","Maj","Czerwiec","Lipiec","Sierpień","Wrzesień","Październik","Listopad","Grudzień"];
function renderCalendar(){
 $("#monthLabel").textContent=`${months[shown.getMonth()]} ${shown.getFullYear()}`;
 const grid=$("#calendar");grid.innerHTML="";
 ["Pn","Wt","Śr","Cz","Pt","Sb","Nd"].forEach(d=>{const e=document.createElement("span");e.textContent=d;grid.append(e);});
 const offset=(new Date(shown.getFullYear(),shown.getMonth(),1).getDay()+6)%7;
 const count=new Date(shown.getFullYear(),shown.getMonth()+1,0).getDate();
 for(let i=0;i<offset;i++){const e=document.createElement("span");e.className="empty";grid.append(e);}
 for(let d=1;d<=count;d++){const e=document.createElement("button");e.className="day";e.textContent=d;
 if(selected.getFullYear()===shown.getFullYear()&&selected.getMonth()===shown.getMonth()&&selected.getDate()===d)e.classList.add("selected");
 e.addEventListener("click",()=>{selected=new Date(shown.getFullYear(),shown.getMonth(),d);renderCalendar();$("#selectedDate").textContent=selected.toLocaleDateString("pl-PL",{weekday:"long",day:"numeric",month:"long",year:"numeric"});$("#eventInfo").textContent="Brak opublikowanego terminu na ten dzień. Sprawdź oficjalne ogłoszenia parafialne.";});grid.append(e);}
}
$("#prevMonth").addEventListener("click",()=>{shown.setMonth(shown.getMonth()-1);renderCalendar();});
$("#nextMonth").addEventListener("click",()=>{shown.setMonth(shown.getMonth()+1);renderCalendar();});
$("#selectedDate").textContent=selected.toLocaleDateString("pl-PL",{weekday:"long",day:"numeric",month:"long",year:"numeric"});renderCalendar();

// Lokalne powiadomienia testowe; powiadomienia push dla wszystkich wymagają backendu.
$("#enableNotifications").addEventListener("click",async()=>{
 if(!("Notification"in window)){ $("#notificationStatus").textContent="Ta przeglądarka nie obsługuje powiadomień.";return;}
 const permission=await Notification.requestPermission();
 $("#notificationStatus").textContent=permission==="granted"?"Zezwolono na powiadomienia na tym urządzeniu.":"Nie przyznano uprawnienia.";
});
$("#testNotification").addEventListener("click",()=>{
 if("Notification"in window&&Notification.permission==="granted")new Notification("Go Kolęda",{body:"To jest test powiadomień."});
 else $("#notificationStatus").textContent="Najpierw włącz powiadomienia i zezwól przeglądarce.";
});

// Czat korzysta z serwerowego API; klucz nie jest wysyłany do przeglądarki.
const history=[];
async function checkAI(){try{await fetch("/api/health");$("#aiStatus").textContent="Serwer działa · wymagany klucz AI administratora";}catch{$("#aiStatus").textContent="Brak połączenia z serwerem";}}
checkAI();
function bubble(text,who){const b=document.createElement("div");b.className=`bubble ${who}`;b.textContent=text;$("#messages").append(b);$("#messages").scrollTop=$("#messages").scrollHeight;}
$("#chatForm").addEventListener("submit",async e=>{
 e.preventDefault();const input=$("#chatInput"),message=input.value.trim();if(!message)return;
 bubble(message,"user");input.value="";const wait=document.createElement("div");wait.className="bubble bot";wait.textContent="Chwileczkę…";$("#messages").append(wait);
 const button=e.submitter;if(button)button.disabled=true;
 try{const r=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message,history})});const data=await r.json();wait.remove();if(!r.ok)throw new Error(data.error||"Błąd połączenia.");bubble(data.answer,"bot");history.push({role:"user",content:message},{role:"assistant",content:data.answer});}
 catch(err){wait.remove();bubble(err.message,"bot");}
 if(button)button.disabled=false;
});
