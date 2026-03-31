const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

let sensorData = {
  distance: 0,
  gas: 0
};

// Receive data from ESP32
app.post("/update", (req, res) => {
  sensorData = req.body;
  console.log("Data received:", sensorData);
  res.sendStatus(200);
});

// Send data to website
app.get("/data", (req, res) => {
  res.json(sensorData);
});

// Serve webpage
app.use(express.static("public"));

app.listen(3000, () => {
  console.log("Server running on http://localhost:3000");
});
