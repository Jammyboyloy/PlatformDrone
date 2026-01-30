<template>
  <div class="container mt-3">
    <div class="d-flex justify-content-between align-items-center">
      <h3>🛸 Drone Control Center</h3>
      <span class="badge" :class="online ? 'bg-success' : 'bg-danger'">
        {{ online ? 'SYSTEM ONLINE' : 'SYSTEM OFFLINE' }}
      </span>
    </div>

    <div class="row my-3 text-center">
      <div class="col-md-4">
        <div class="card shadow-sm p-3">
          <h6>Battery</h6>
          <div class="progress" style="height: 20px;">
            <div class="progress-bar progress-bar-striped progress-bar-animated" 
                 :class="drone.battery < 30 ? 'bg-danger' : 'bg-success'"
                 :style="{ width: drone.battery + '%' }">
              {{ Math.round(drone.battery) }}%
            </div>
          </div>
        </div>
      </div>
      <div class="col-md-4">
        <div class="card shadow-sm p-3">
          <h6>Altitude</h6>
          <span class="h4 mb-0">{{ drone.altitude.toFixed(1) }}m</span>
        </div>
      </div>
      <div class="col-md-4">
        <div class="card shadow-sm p-3">
          <h6>Mission Status</h6>
          <span class="badge" :class="statusClass">{{ drone.status.toUpperCase() }}</span>
        </div>
      </div>
    </div>

    <div class="card p-3 mb-3 bg-light">
      <div class="mb-3 text-center">
        <button class="btn btn-success btn-lg me-2" @click="cmd('takeoff')">TAKEOFF</button>
        <button class="btn btn-danger btn-lg me-2" @click="cmd('land')">LAND</button>
        <button class="btn btn-warning btn-lg" @click="cmd('rth')">🏠 RETURN HOME</button>
      </div>
      <div class="text-center">
        <button class="btn btn-primary me-1" @click="cmd('forward')">Forward</button>
        <div class="my-1">
          <button class="btn btn-primary me-1" @click="cmd('left')">Left</button>
          <button class="btn btn-secondary me-1" @click="cmd('stop')">STOP</button>
          <button class="btn btn-primary" @click="cmd('right')">Right</button>
        </div>
        <button class="btn btn-primary" @click="cmd('backward')">Backward</button>
      </div>
    </div>

    <div id="map" class="map-container"></div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, nextTick } from "vue";
import axios from "axios";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const online = ref(false);
const drone = ref({
  lat: 11.556,
  lng: 104.928,
  altitude: 0,
  battery: 100,
  status: "idle"
});

let map, marker;

const statusClass = computed(() => {
  if (drone.value.status === 'flying') return 'bg-primary';
  if (drone.value.status === 'rth') return 'bg-warning text-dark';
  if (drone.value.status === 'landing') return 'bg-info text-dark';
  return 'bg-secondary';
});

const cmd = (c) => axios.post("http://localhost:3000/api/command", { command: c });

onMounted(async () => {
  await nextTick();
  map = L.map("map").setView([11.556, 104.928], 17);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(map);
  marker = L.marker([11.556, 104.928]).addTo(map);

  setInterval(async () => {
    try {
      const { data } = await axios.get("http://localhost:3000/api/telemetry");
      drone.value = data; // Update reactive state
      
      if (data.lat && data.lng) {
        marker.setLatLng([data.lat, data.lng]);
        map.panTo([data.lat, data.lng]);
        online.value = true;
      }
    } catch (e) {
      online.value = false;
    }
  }, 1000);
});
</script>

<style scoped>
.map-container {
  height: 400px;
  border-radius: 12px;
  border: 2px solid #dee2e6;
}
.btn-lg {
  font-weight: bold;
  padding: 10px 30px;
}
</style>