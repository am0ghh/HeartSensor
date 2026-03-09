#include <Arduino.h>
#include <Wire.h>
#include <WiFi.h>
#include <WebSocketsServer.h>
#include <ArduinoJson.h>
#include "MAX30105.h"
#include "heartRate.h"

const char* ssid = "YOUR_SSID_HERE";         
const char* password = "YOUR_PASSWORD_HERE"; 

MAX30105 particleSensor;
WebSocketsServer webSocket = WebSocketsServer(81);

const byte RATE_SIZE = 4; 
byte rates[RATE_SIZE]; 
byte rateSpot = 0;
long lastBeat = 0;
float beatsPerMinute = 0;
int beatAvg = 0;

const unsigned long BROADCAST_INTERVAL = 40; 
unsigned long lastBroadcast = 0;

void webSocketEvent(uint8_t num, WStype_t type, uint8_t * payload, size_t length) {
    if (type == WStype_CONNECTED) {
        IPAddress ip = webSocket.remoteIP(num);
        Serial.printf("[%u] Connected from %d.%d.%d.%d\n", num, ip[0], ip[1], ip[2], ip[3]);
    }
}

void setup() {
    Serial.begin(115200);
    Wire.begin(18, 19);

    if (!particleSensor.begin(Wire, I2C_SPEED_FAST)) {
        Serial.println("MAX30102 not found! Check wiring on 18/19.");
        while (1);
    }

    particleSensor.softReset();
    delay(100);
    particleSensor.setup(); 
    particleSensor.setPulseAmplitudeRed(0x1F); 
    particleSensor.setPulseAmplitudeIR(0x1F); 

    Serial.printf("Connecting to %s...", ssid);
    WiFi.begin(ssid, password);
    WiFi.setSleep(false);
    
    int attempts = 0;
    while (WiFi.status() != WL_CONNECTED && attempts < 20) {
        delay(500);
        Serial.print(".");
        attempts++;
    }

    if (WiFi.status() == WL_CONNECTED) {
        Serial.println("\nWiFi connected!");
        Serial.print("IP Address: ");
        Serial.println(WiFi.localIP()); 
        webSocket.begin();
        webSocket.onEvent(webSocketEvent);
    } else {
        Serial.println("\nWiFi connection failed.");
    }
}

void loop() {
    if (WiFi.status() == WL_CONNECTED) {
        webSocket.loop();
    }

    long irValue = particleSensor.getIR();

    if (irValue < 50000) {
        if (millis() - lastBroadcast >= BROADCAST_INTERVAL) {
            lastBroadcast = millis();
            Serial.println("No finger detected.");
        }
    } else {
        if (checkForBeat(irValue) == true) {
            long delta = millis() - lastBeat;
            lastBeat = millis();
            
            float newBpm = 60 / (delta / 1000.0);

            if (newBpm < 255 && newBpm > 20) {
                beatsPerMinute = newBpm;
                rates[rateSpot++] = (byte)beatsPerMinute;
                rateSpot %= RATE_SIZE;
                beatAvg = 0;
                for (byte x = 0 ; x < RATE_SIZE ; x++) beatAvg += rates[x];
                beatAvg /= RATE_SIZE;
            }
        }

        unsigned long now = millis();
        if (now - lastBroadcast >= BROADCAST_INTERVAL) {
            lastBroadcast = now;

            Serial.print("Heart Rate (BPM): "); 
            Serial.print(beatsPerMinute);
            Serial.print(" | Avg BPM: "); 
            Serial.print(beatAvg);
            Serial.print(" | IR: "); 
            Serial.println(irValue);

            if (WiFi.status() == WL_CONNECTED) {
                StaticJsonDocument<128> doc;
                doc["ir"] = irValue;
                doc["bpm"] = (int)beatsPerMinute;
                doc["avg"] = beatAvg;
                String jsonString;
                serializeJson(doc, jsonString);
                webSocket.broadcastTXT(jsonString);
            }
        }
    }
}
