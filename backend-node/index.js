const express = require("express");
const cors = require("cors");
const mqtt = require("mqtt");

const app = express();
app.use(cors());
app.use(express.json());

// Connect to your local Mosquitto broker
const client = mqtt.connect("mqtt://localhost:1883");

let drone = {
  lat: 11.556,
  lng: 104.928,
  homeLat: 11.556,
  homeLng: 104.928,
  altitude: 0,
  speed: 0,
  battery: 100,
  status: "idle", // flying | landing | rth | idle
  direction: "stop"
};

client.on("connect", () => {
  console.log("MQTT connected");
  client.subscribe("drone/commands");
});

client.on("message", (topic, msg) => {
  const cmd = msg.toString();
  console.log("CMD Received:", cmd);

  if (cmd === "takeoff" && drone.status === "idle") {
    drone.altitude = 5;
    drone.speed = 2;
    drone.status = "flying";
    drone.homeLat = drone.lat;
    drone.homeLng = drone.lng;
  } else if (cmd === "land") {
    drone.status = "landing";
  } else if (cmd === "stop") {
    drone.speed = 0;
    drone.direction = "stop";
  } else if (cmd === "rth") {
    drone.status = "rth";
  } else if (["forward", "backward", "left", "right"].includes(cmd)) {
    drone.direction = cmd;
    drone.speed = 3;
    drone.status = "flying";
  }
});

// Physics and Safety Loop
setInterval(() => {
  // --- SAFETY: Auto-RTH on Low Battery ---
  if (drone.battery < 25 && drone.status !== "rth" && drone.status !== "idle") {
    drone.status = "rth";
  }

  // --- LOGIC: Handle States ---
  if (drone.status === "flying") {
    moveDrone();
  } else if (drone.status === "rth") {
    returnHome();
  } else if (drone.status === "landing") {
    if (drone.altitude > 0) {
      drone.altitude -= 0.5;
    } else {
      drone.status = "idle";
      drone.speed = 0;
    }
  }

  // --- LOGIC: Battery Drain ---
  const drain = drone.status === "idle" ? 0.01 : 0.1;
  drone.battery = Math.max(drone.battery - drain, 0);

  // Broadcast telemetry via MQTT
  client.publish("drone/telemetry", JSON.stringify(drone));
}, 1000);

function moveDrone() {
  const step = 0.0002; 
  if (drone.direction === "forward") drone.lat += step;
  if (drone.direction === "backward") drone.lat -= step;
  if (drone.direction === "right") drone.lng += step;
  if (drone.direction === "left") drone.lng -= step;
}

function returnHome() {
  const step = 0.0002;
  const distLat = drone.homeLat - drone.lat;
  const distLng = drone.homeLng - drone.lng;

  if (Math.abs(distLat) < step && Math.abs(distLng) < step) {
    drone.status = "landing";
    return;
  }

  drone.lat += distLat > 0 ? step : -step;
  drone.lng += distLng > 0 ? step : -step;
}

app.get("/api/telemetry", (_, res) => res.json(drone));
app.post("/api/command", (req, res) => {
  client.publish("drone/commands", req.body.command);
  res.json({ ok: true });
});

app.listen(3000, () => console.log("Backend running on port 3000"));