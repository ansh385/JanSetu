'use strict';
(() => {
  const host=document.getElementById('liveMap');
  if(!host||!window.L){if(host)host.textContent='Map library could not load. Check your connection.';return;}
  const fallback=[23.2472,72.4963]; // Kalol, Gujarat: map's initial view only.
  const map=L.map(host,{scrollWheelZoom:false}).setView(fallback,12);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
    maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a>'
  }).addTo(map);
  const reportLayer=L.layerGroup().addTo(map);
  let userMarker=null;
  const safe=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  function renderReports(rows){
    reportLayer.clearLayers();
    const located=rows.filter(row=>Number.isFinite(Number(row.latitude))&&Number.isFinite(Number(row.longitude))&&row.latitude!==null&&row.longitude!==null);
    located.forEach(row=>{
      const marker=L.marker([Number(row.latitude),Number(row.longitude)]).addTo(reportLayer);
      marker.bindPopup('<strong>'+safe(row.title)+'</strong><br>'+safe(row.category)+' · '+safe(row.locality)+'<br><small>'+safe(row.reference_code)+' · Approved community report</small>');
    });
    const note=document.getElementById('mapStatus');
    if(note)note.textContent=located.length+' approved report location(s) shown. Reports without shared coordinates are not pinned.';
  }
  window.addEventListener('jansetu:reports',event=>renderReports(Array.isArray(event.detail)?event.detail:[]));
  window.addEventListener('jansetu:location',event=>{
    const {latitude,longitude}=event.detail||{};
    if(!Number.isFinite(latitude)||!Number.isFinite(longitude))return;
    if(userMarker)map.removeLayer(userMarker);
    userMarker=L.circleMarker([latitude,longitude],{radius:8,color:'#123c35',weight:2,fillColor:'#d7ef68',fillOpacity:1}).addTo(map).bindPopup('Your current location (only used when you choose to attach it to a report).');
    map.setView([latitude,longitude],15);
  });
  document.getElementById('mapStatus').textContent='Map centred on Kalol, Gujarat. Allow location access to centre on your device.';
  setTimeout(()=>map.invalidateSize(),150);
})();
