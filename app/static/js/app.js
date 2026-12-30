const $ = id => document.getElementById(id);
let currentCity = "Bahawalpur", weatherData = null, tempUnit = "C", charts = {}, map = null, marker = null, radarLayer = null, historyRows = [];
const codeText = c => ({0:"Clear sky",1:"Mainly clear",2:"Partly cloudy",3:"Overcast",45:"Fog",48:"Depositing rime fog",51:"Light drizzle",53:"Drizzle",55:"Dense drizzle",61:"Slight rain",63:"Moderate rain",65:"Heavy rain",71:"Slight snow",73:"Moderate snow",75:"Heavy snow",80:"Rain showers",81:"Moderate rain showers",82:"Violent rain showers",95:"Thunderstorm",96:"Thunderstorm with hail",99:"Thunderstorm with heavy hail"}[c] || "Variable conditions");
const iconFor = c => c===0?"☀":c<=2?"⛅":c===3?"☁":[45,48].includes(c)?"〰":[51,53,55,61,63,65,80,81,82].includes(c)?"🌧":[71,73,75].includes(c)?"❄":"⛈";
const fmtTemp = v => v==null?"--":`${Math.round(tempUnit==="C"?v:(v*9/5+32))}°`;
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2800)}
async function api(path){const r=await fetch(path);const d=await r.json();if(!r.ok)throw new Error(d.detail||"Request failed");return d}
function chart(id,type,data,options={}){if(charts[id])charts[id].destroy();const ctx=$(id);charts[id]=new Chart(ctx,{type,data,options:{responsive:true,maintainAspectRatio:true,plugins:{legend:{labels:{color:"#91a4bf",font:{size:9}}}},scales:{x:{ticks:{color:"#8092ad",font:{size:8},maxTicksLimit:8},grid:{color:"rgba(150,180,220,.07)"}},y:{ticks:{color:"#8092ad",font:{size:8}},grid:{color:"rgba(150,180,220,.07)"}}},...options}})}
async function loadCity(city){
 currentCity=city;$("cityInput").value=city;
 try{
  const w=await api(`/api/weather?city=${encodeURIComponent(city)}`);weatherData=w;renderWeather(w);
  const ins=await api(`/api/insights?city=${encodeURIComponent(city)}`);renderInsights(ins);
  renderAlerts(ins);await loadForecast(7);updateMap(w);$("updatedAt").textContent="UPDATED "+new Date().toLocaleTimeString();
 }catch(e){toast(e.message);$("updatedAt").textContent="DATA CONNECTION ISSUE"}
}
function renderWeather(w){
 const c=w.current,d=w.daily,l=w.location;
 $("locationName").textContent=[l.name,l.country].filter(Boolean).join(", ");$("temperature").textContent=Math.round(tempUnit==="C"?c.temperature_2m:c.temperature_2m*9/5+32);$("tempUnit").textContent="°"+tempUnit;
 $("condition").textContent=codeText(c.weather_code);$("weatherIcon").textContent=iconFor(c.weather_code);
 $("feels").textContent=fmtTemp(c.apparent_temperature);$("high").textContent=fmtTemp(d.temperature_2m_max?.[0]);$("low").textContent=fmtTemp(d.temperature_2m_min?.[0]);
 $("humidity").innerHTML=`${c.relative_humidity_2m??"--"}<small>%</small>`;$("wind").innerHTML=`${c.wind_speed_10m??"--"}<small> km/h</small>`;
 $("windDirection").textContent=`Direction ${c.wind_direction_10m??"--"}° · Gust ${c.wind_gusts_10m??"--"} km/h`;
 $("pressure").innerHTML=`${Math.round(c.pressure_msl??0)||"--"}<small> hPa</small>`;$("cloud").innerHTML=`${c.cloud_cover??"--"}<small>%</small>`;
 $("localDate").textContent=new Date(c.time).toLocaleString([],{weekday:"long",month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"});
 $("sunTimes").textContent=`Sunrise ${d.sunrise?.[0]?.slice(11,16)||"--"} · Sunset ${d.sunset?.[0]?.slice(11,16)||"--"}`;
 const h=w.hourly,now=new Date(c.time).getTime(),idx=h.time.findIndex(t=>new Date(t).getTime()>=now),start=Math.max(0,idx);
 const labels=h.time.slice(start,start+24).map(t=>t.slice(11,16));
 const temps=h.temperature_2m.slice(start,start+24).map(v=>tempUnit==="C"?v:v*9/5+32);
 const rain=h.precipitation_probability.slice(start,start+24);
 chart("hourlyChart","line",{labels,datasets:[{label:"Temperature °"+tempUnit,data:temps,borderColor:"#55d2e5",backgroundColor:"rgba(85,210,229,.12)",fill:true,tension:.4,pointRadius:0}]});
 chart("rainChart","bar",{labels:labels.slice(0,12),datasets:[{label:"Rain probability %",data:rain.slice(0,12),backgroundColor:"rgba(117,143,255,.65)",borderRadius:4}]},{scales:{y:{min:0,max:100,ticks:{color:"#8092ad"},grid:{color:"rgba(150,180,220,.07)"}}}});
 renderWeek(d);
}
function renderWeek(d){$("weekStrip").innerHTML=(d.time||[]).slice(0,7).map((day,i)=>`<div class="week-day"><small>${new Date(day+"T12:00:00").toLocaleDateString([],{weekday:"short"})}</small><b>${iconFor(d.weather_code[i])}</b><strong>${fmtTemp(d.temperature_2m_max[i])}</strong><small>${fmtTemp(d.temperature_2m_min[i])}</small></div>`).join("")}
function renderInsights(data){$("insights").innerHTML=data.insights.map(x=>`<div class="insight ${x.level}"><b>${x.title}</b><p>${x.detail}</p></div>`).join("")}
function renderAlerts(data){$("alertList").innerHTML=data.insights.map(x=>`<div class="insight ${x.level}"><b>${x.level.toUpperCase()} · ${x.title}</b><p>${x.detail}</p></div>`).join("")+`<p class="data-note">${data.disclaimer}</p>`}
async function loadForecast(days){try{const d=await api(`/api/forecast?city=${encodeURIComponent(currentCity)}&days=${days}`);const a=d.daily;chart("dailyChart","line",{labels:a.time,datasets:[{label:"Maximum °C",data:a.temperature_2m_max,borderColor:"#56d2e4",tension:.35},{label:"Minimum °C",data:a.temperature_2m_min,borderColor:"#8d8bff",tension:.35}]});$("forecastList").innerHTML=a.time.map((day,i)=>`<div class="forecast-row"><div class="day">${new Date(day+"T12:00:00").toLocaleDateString([],{weekday:"long",month:"short",day:"numeric"})}</div><div class="weather">${iconFor(a.weather_code[i])}</div><div class="temps">${fmtTemp(a.temperature_2m_max[i])}<span>${fmtTemp(a.temperature_2m_min[i])}</span></div><div class="metric-note">Rain ${a.precipitation_probability_max?.[i]??"—"}%</div></div>`).join("");}catch(e){toast(e.message)}}
function updateMap(w){
 if(!window.L)return;const l=w.location;
 if(!map){map=L.map("weatherMap").setView([l.latitude,l.longitude],8);L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:18,attribution:"© OpenStreetMap"}).addTo(map)}
 map.setView([l.latitude,l.longitude],8);if(marker)marker.remove();marker=L.marker([l.latitude,l.longitude]).addTo(map).bindPopup(`<b>${l.name}</b><br>${fmtTemp(w.current.temperature_2m)} · ${codeText(w.current.weather_code)}`).openPopup();$("mapTitle").textContent=`${l.name} · current location`;
 loadRadar();
}
async function loadRadar(){
 try{const d=await api("/api/radar");const frames=d.radar?.past||[];if(!frames.length){$("radarStatus").textContent="NO RADAR FRAMES";return}
 const f=frames[frames.length-1],host=d.host,template=`${host}${f.path}/256/{z}/{x}/{y}/2/1_1.png`;
 if(radarLayer)radarLayer.remove();radarLayer=L.tileLayer(template,{opacity:.55,attribution:"Radar © RainViewer"}).addTo(map);$("radarStatus").textContent="RAINVIEWER RADAR";
 }catch(e){$("radarStatus").textContent="RADAR UNAVAILABLE"}
}
async function loadHistory(){
 const start=$("historyStart").value,end=$("historyEnd").value;if(!start||!end){toast("Select both dates.");return}
 try{const d=await api(`/api/history?city=${encodeURIComponent(currentCity)}&start=${start}&end=${end}`),a=d.daily;historyRows=a.time.map((date,i)=>({date,tmax:a.temperature_2m_max[i],tmin:a.temperature_2m_min[i],precipitation:a.precipitation_sum[i],wind:a.wind_speed_10m_max[i]}));chart("historyChart","line",{labels:a.time,datasets:[{label:"Maximum °C",data:a.temperature_2m_max,borderColor:"#55d2e5",tension:.3},{label:"Minimum °C",data:a.temperature_2m_min,borderColor:"#9b8bff",tension:.3}]});$("historyMessage").textContent=`Loaded ${historyRows.length} daily archive records from ${d.source}.`; $("csvBtn").disabled=false}catch(e){toast(e.message);$("historyMessage").textContent=e.message}
}
function exportCSV(){if(!historyRows.length)return;const keys=Object.keys(historyRows[0]);const csv=[keys.join(","),...historyRows.map(r=>keys.map(k=>r[k]??"").join(","))].join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="skycast_historical_weather.csv";a.click();URL.revokeObjectURL(a.href)}
async function compareCities(){const cities=$("compareInput").value;try{const d=await api(`/api/compare?cities=${encodeURIComponent(cities)}`);$("compareGrid").innerHTML=d.cities.map(x=>x.error?`<div class="compare-card"><h4>${x.city}</h4><p>${x.error}</p></div>`:`<div class="compare-card"><h4>${x.location.name}, ${x.location.country||""}</h4><strong>${fmtTemp(x.temperature)}</strong><p>${codeText(x.condition_code)}</p><p>Humidity ${x.humidity??"--"}% · Wind ${x.wind??"--"} km/h</p>`).join("")}catch(e){toast(e.message)}}
function navigate(page){document.querySelectorAll(".page").forEach(x=>x.classList.remove("active"));$(page+"Page").classList.add("active");document.querySelectorAll(".nav-link").forEach(x=>x.classList.toggle("active",x.dataset.page===page));$("pageTitle").textContent=({overview:"Overview",forecast:"Forecast center",radar:"Weather radar",history:"Historical analytics",compare:"City comparison",alerts:"Weather alert center"})[page]||"Overview";if(page==="radar"&&map)setTimeout(()=>map.invalidateSize(),100)}
document.querySelectorAll(".nav-link").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();navigate(a.dataset.page)}));
$("searchBtn").onclick=()=>loadCity($("cityInput").value.trim()||"Bahawalpur");$("cityInput").addEventListener("keydown",e=>{if(e.key==="Enter")$("searchBtn").click()});
$("unitBtn").onclick=()=>{tempUnit=tempUnit==="C"?"F":"C";$("unitBtn").textContent="°"+tempUnit;if(weatherData)renderWeather(weatherData);if(weatherData)loadForecast(+$("forecastDays").value)};
$("forecastDays").onchange=e=>loadForecast(+e.target.value);$("historyBtn").onclick=loadHistory;$("csvBtn").onclick=exportCSV;$("compareBtn").onclick=compareCities;
const today=new Date(),end=new Date(today);end.setDate(end.getDate()-1);const start=new Date(end);start.setDate(start.getDate()-6);
$("historyStart").value=start.toISOString().slice(0,10);$("historyEnd").value=end.toISOString().slice(0,10);
loadCity(currentCity);
