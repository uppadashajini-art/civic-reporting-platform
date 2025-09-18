const citizenBtn = document.getElementById('citizenBtn');
const adminBtn = document.getElementById('adminBtn');
const citizenSection = document.getElementById('citizenSection');
const adminSection = document.getElementById('adminSection');

citizenBtn.onclick = () => { citizenSection.style.display='block'; adminSection.style.display='none'; citizenBtn.classList.add('active'); adminBtn.classList.remove('active'); }
adminBtn.onclick = () => { citizenSection.style.display='none'; adminSection.style.display='block'; adminBtn.classList.add('active'); citizenBtn.classList.remove('active'); initMap(); fetchAndPlaceReports(); }

document.getElementById('useLocation').onclick = async () => {
  if (!navigator.geolocation) { alert('Geolocation not available'); return }
  navigator.geolocation.getCurrentPosition((pos)=>{
    const lat = pos.coords.latitude, lon = pos.coords.longitude;
    document.getElementById('latitude').value = lat;
    document.getElementById('longitude').value = lon;
    document.getElementById('locationDisplay').innerText = `Lat: ${lat.toFixed(5)}, Lon: ${lon.toFixed(5)}`;
  }, (err)=>{ alert('Failed to get location: '+err.message) })
}

document.getElementById('reportForm').onsubmit = async (e) => {
  e.preventDefault();
  const form = e.target;
  const data = new FormData();
  data.append('category', document.getElementById('category').value);
  data.append('description', document.getElementById('description').value || '');
  const lat = document.getElementById('latitude').value;
  const lon = document.getElementById('longitude').value;
  if (!lat || !lon) { if (!confirm('No location set. Submit without GPS?')) return; }
  data.append('latitude', lat || 0);
  data.append('longitude', lon || 0);
  const img = document.getElementById('imageInput').files[0];
  if (img) data.append('image', img);
  const btn = document.getElementById('submitReport');
  btn.disabled = true;
  btn.innerText = 'Submitting...';
  try {
    const res = await fetch('/api/report', { method:'POST', body: data });
    const j = await res.json();
    if (j.success) { alert('Report submitted — ID: '+j.id); form.reset(); document.getElementById('locationDisplay').innerText='No location selected'; loadMyReports(); }
    else alert('Error: '+(j.error||'unknown'));
  } catch (err) {
    alert('Submit failed: '+err);
  } finally {
    btn.disabled = false;
    btn.innerText = 'Submit report';
  }
}

async function loadMyReports(){
  const res = await fetch('/api/reports');
  const arr = await res.json();
  const ul = document.getElementById('reportsList');
  ul.innerHTML = '';
  for (const r of arr.slice(0,10)){
    const li = document.createElement('li');
    li.innerHTML = `<strong>#${r.id} [${r.category}]</strong> - ${r.description || 'No description'} <br><em>Status: ${r.status}</em>`;
    if (r.image_filename){
      const img = document.createElement('img');
      img.src = '/uploads/'+r.image_filename;
      img.className = 'small-img';
      li.appendChild(img);
    }
    ul.appendChild(li);
  }
}
loadMyReports();

/* --- Admin map --- */
let map, markersLayer;
function initMap(){
  if (map) return;
  map = L.map('map').setView([23.5,85.33], 6); // center India-ish
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
  markersLayer = L.layerGroup().addTo(map);
}

async function fetchAndPlaceReports(){
  const res = await fetch('/api/reports');
  const arr = await res.json();
  markersLayer.clearLayers();
  for (const r of arr){
    const marker = L.marker([r.latitude, r.longitude]);
    let popup = `<div><strong>#${r.id} ${r.category}</strong><br>${r.description || ''}<br><em>Status: ${r.status}</em>`;
    if (r.image_filename) popup += `<br><img src="/uploads/${r.image_filename}" style="max-width:200px;margin-top:8px">`;
    popup += `<br><div style="margin-top:8px">Set status: <select onchange="changeStatus(${r.id}, this.value)"><option value="">--</option><option value="received">received</option><option value="in progress">in progress</option><option value="resolved">resolved</option></select></div>`;
    popup += `</div>`;
    marker.bindPopup(popup);
    marker.addTo(markersLayer);
  }
}

window.changeStatus = async (id, status) => {
  if (!status) return;
  await fetch('/api/update_status', {method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({id, status})});
  alert('Status updated');
  fetchAndPlaceReports();
  loadMyReports();
}

document.getElementById('refreshReports').onclick = fetchAndPlaceReports;
