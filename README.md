# HeartSensor: ESP32 Heart-Rate Monitor with Live Web Dashboard

A MAX30102 pulse sensor read over I²C by an ESP32, streaming beat data over WebSocket to a React dashboard that plots the raw IR waveform in real time.

## What it does

* **Sensor interface** — MAX30102 brought up over I²C at fast mode (400 kHz) on GPIO 18/19, with red and IR LED pulse amplitudes set to `0x1F`.
* **Beat detection** — uses SparkFun's `checkForBeat()` on the raw IR channel; instantaneous BPM is computed from the interval between detected beats.
* **Smoothing** — a 4-sample rolling mean over recent BPM values, with outliers outside 20–255 BPM rejected before they enter the buffer.
* **Finger detection** — IR values below 50,000 are treated as "no finger present" and suppress output.
* **Streaming** — BPM, averaged BPM, and the raw IR sample are serialized to JSON and broadcast over WebSocket every 40 ms (25 Hz).
* **Dashboard** — React 18 + Vite + Recharts, plotting the live IR waveform.

## What it does *not* do

Worth stating plainly, since the MAX30102 is capable of more than this firmware asks of it:

* **No SpO₂.** The sensor supports it and the red channel is powered, but no ratio-of-ratios calculation is implemented. Only `getIR()` and `checkForBeat()` are used.
* **No filtering beyond the 4-sample mean.** There is no band-pass, no notch, and no motion-artifact rejection.
* **No measured latency.** End-to-end latency has never been instrumented.
* **No calibration against a reference.** BPM has not been validated against a commercial monitor.

## Hardware

* **Microcontroller:** ESP32 DevKit V1
* **Sensor:** MAX30102 pulse oximeter breakout
* **Wiring:** SDA → GPIO 18 · SCL → GPIO 19 · VCC → 5V (VIN) · GND → common ground

## Setup

### Firmware (PlatformIO)

1. Open in VS Code with the PlatformIO extension.
2. Dependencies in `platformio.ini`:
   * `SparkFun MAX3010x Pulse and Proximity Sensor Library`
   * `Links2004/WebSockets`
   * `bblanchon/ArduinoJson`
3. **Set your network credentials** at the top of `main.cpp`:
   ```cpp
   const char* ssid     = "YOUR_SSID_HERE";
   const char* password = "YOUR_PASSWORD_HERE";
   ```
   The ESP32 joins an existing network in station mode. Open the serial monitor at 115200 baud after flashing to read the assigned IP address — you need it for the dashboard.

### Dashboard (React/Vite)

```bash
cd webapp/heart-rate-frontend
npm install
npm run dev
```

Point the dashboard's WebSocket target at `ws://<ESP32_IP>:81`, using the IP from the serial monitor.

## Usage

1. Flash the firmware and note the ESP32's IP from the serial monitor.
2. Start the dashboard and connect to the device's WebSocket on port 81.
3. Rest a finger lightly on the sensor — pressing hard restricts capillary flow and degrades the signal.
4. Allow several seconds for the rolling average to populate before the BPM reading settles.

## Possible next steps

* Implement real SpO₂ from the red/IR AC and DC components.
* Add a 0.5–5 Hz band-pass to the IR signal ahead of beat detection.
* Measure end-to-end latency and validate BPM against a reference oximeter.
* Move credentials out of source into a gitignored header.

## License

MIT License
