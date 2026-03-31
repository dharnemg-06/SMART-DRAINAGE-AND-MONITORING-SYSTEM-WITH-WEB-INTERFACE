#include <WiFi.h>
#include <WebServer.h>
#include <HTTPClient.h>

/////////////////////
// WIFI CONFIG
/////////////////////
const char* ssid = "MG";
const char* password = "backspace";

/////////////////////
// RELAY PINS (ACTIVE LOW)
/////////////////////
#define RELAY_GAS   13   // Gas fan relay
#define RELAY_ULTRA 16   // Ultrasonic fan relay

/////////////////////
// GAS SENSOR
/////////////////////
#define GAS_PIN 34      // MQ sensor analog pin
int gasValue = 0;
int gasThreshold = 5000;   // Adjust after testing

/////////////////////
// WEB SERVER
/////////////////////
WebServer server(80);
int lastDistance = -1;
const char* dashboardURL = "http://192.168.1.XXX:3000/api/iot/esp32";  // Update to your laptop IP
unsigned long lastSendTime = 0;
const unsigned long SEND_INTERVAL = 5000; // Send data every 5 seconds

/////////////////////
// HANDLE DISTANCE (FROM ARDUINO)
/////////////////////
void handleDistance() {
  if (server.hasArg("distance")) {
    int distance = server.arg("distance").toInt();

    // Ultrasonic fan control
    if (distance > 0 && distance < 10) {
      digitalWrite(RELAY_ULTRA, LOW);   // Relay ON
    } else {
      digitalWrite(RELAY_ULTRA, HIGH);  // Relay OFF
    }

    if (distance != lastDistance) {
      Serial.print("Distance received: ");
      Serial.print(distance);
      Serial.println(" cm");
      lastDistance = distance;
    }
  }

  server.send(200, "text/plain", "OK");
}

/////////////////////
// SEND DATA TO DASHBOARD
/////////////////////
void sendToDashboard() {
  if (millis() - lastSendTime < SEND_INTERVAL) {
    return;  // Not time to send yet
  }
  
  HTTPClient http;
  
  String payload = "{\"gasLevel\":" + String(gasValue);
  payload += ",\"gasThreshold\":" + String(gasThreshold);
  payload += ",\"relayGasStatus\":\"" + String(digitalRead(RELAY_GAS) == LOW ? "ON" : "OFF") + "\"";
  payload += ",\"relayUltraStatus\":\"" + String(digitalRead(RELAY_ULTRA) == LOW ? "ON" : "OFF") + "\"";
  payload += "}";

  Serial.print("📤 Sending to Dashboard: ");
  Serial.println(payload);

  http.begin(dashboardURL);
  http.addHeader("Content-Type", "application/json");
  
  int httpResponseCode = http.POST(payload);
  
  if (httpResponseCode > 0) {
    String response = http.getString();
    Serial.print("✅ Response: ");
    Serial.println(httpResponseCode);
  } else {
    Serial.print("❌ Error: ");
    Serial.println(httpResponseCode);
  }
  
  http.end();
  lastSendTime = millis();
}

/////////////////////
// SETUP
/////////////////////
void setup() {
  Serial.begin(115200);
  delay(1000);

  // Relay pins
  pinMode(RELAY_GAS, OUTPUT);
  pinMode(RELAY_ULTRA, OUTPUT);

  // Turn OFF relays initially
  digitalWrite(RELAY_GAS, HIGH);
  digitalWrite(RELAY_ULTRA, HIGH);

  // WiFi connection
  Serial.println("\n🔗 Connecting to WiFi...");
  WiFi.begin(ssid, password);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println();
    Serial.print("✅ Connected! ESP32 IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("\n⚠️ WiFi connection failed");
  }

  // HTTP endpoint
  server.on("/distance", handleDistance);
  server.begin();
  Serial.println("📡 HTTP server started on port 80");
}

/////////////////////
// LOOP  
/////////////////////
void loop() {
  // Read gas sensor
  gasValue = analogRead(GAS_PIN);

  if (gasValue > gasThreshold) {
    digitalWrite(RELAY_GAS, LOW);   // Fan ON
    Serial.print("⚠️ Gas Detected | Value: ");
    Serial.println(gasValue);
  } else {
    digitalWrite(RELAY_GAS, HIGH);  // Fan OFF
    Serial.print("✅ Safe | Gas Value: ");
    Serial.println(gasValue);
  }

  // Handle web requests
  server.handleClient();

  // Send data to dashboard periodically
  sendToDashboard();

  delay(1000);
}
