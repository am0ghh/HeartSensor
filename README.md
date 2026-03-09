# HeartSensor: A Real-Time ESP32 Heart Rate & SpO2 Monitor

An AI-integrated health monitor that captures live physiological data using a MAX30102 sensor and streams it over a custom WebSocket protocol to a React-based medical dashboard. This project demonstrates embedded systems programming, digital signal processing, and real-time full-stack networking.

## 🚀 Key Features
* **Precision Sensing:** Utilizes the Maxim Integrated SPO2 algorithm for filtered Heart Rate and Oxygen Saturation readings.
* **Real-Time Visualization:** Live waveform graphing using Vite, React, and Recharts.
* **Custom Network Stack:** Operates via an ESP32 Access Point (SoftAP), allowing direct device-to-dashboard communication without external Wi-Fi dependencies.
* **Edge Processing:** Implements harmonic filtering on-device to reject motion artifacts and false beats.

---

## 🛠️ Hardware Requirements
* **Microcontroller:** ESP32 (DevKit V1)
* **Sensor:** MAX30102 High-Sensitivity Pulse Oximeter
* **Connections:**
    * **SDA:** GPIO 18
    * **SCL:** GPIO 19
    * **VCC:** 5V (VIN) for stable Wi-Fi power draw
    * **GND:** Common Ground

---

## 💻 Software Setup

### 1. Embedded Firmware (PlatformIO)
1.  Open the project in VS Code with the **PlatformIO** extension.
2.  Install the following libraries in `platformio.ini`:
    * `SparkFun MAX3010x Pulse and Proximity Sensor Library`
    * `Links2004/WebSockets`
    * `bblanchon/ArduinoJson`
3.  Upload the `main.cpp` code to your ESP32.
4.  Open the Serial Monitor to confirm the Access Point is active at `192.168.4.1`.

### 2. Frontend Dashboard (React/Vite)
1.  Navigate to the webapp folder:
    ```bash
    cd webapp/heart-rate-frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm run dev
    ```

---

## 📖 How to Use
1.  **Connect to Wi-Fi:** On your computer, join the Wi-Fi network named **"ESP32_HeartMonitor"** using the password `password123`.
2.  **Launch Dashboard:** Open your browser to the local URL provided by Vite (usually `http://localhost:5173`).
3.  **Position Finger:** Place your finger lightly on the MAX30102 sensor. Avoid pressing hard to prevent capillary constriction.
4.  **Wait for Calibration:** The system will collect 100 samples (approx. 10 seconds) to prime the DSP algorithm before displaying the first HR/SpO2 reading.

---

## 🏗️ Project Architecture
* **Firmware:** Written in C++ using the Arduino framework. Handles I2C communication, buffer management for the Maxim algorithm, and WebSocket broadcasting.
* **Frontend:** Built with React 18 and Vite. Uses WebSockets for sub-100ms latency data streaming and Recharts for the IR waveform visualization.
* **DSP:** Implements a rolling buffer to calculate the AC/DC components of Red and IR light, providing stable readings even with minor ambient light interference.
