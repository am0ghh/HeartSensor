import { useEffect, useState, useRef } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine,
} from "recharts";

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: "rgba(6,6,10,0.97)",
        border: "1px solid rgba(255,60,80,0.35)",
        borderRadius: "8px",
        padding: "8px 14px",
        fontFamily: "'DM Mono', monospace",
        fontSize: "12px",
        color: "#fff",
      }}>
        <span style={{ color: "#ff3c50" }}>BPM </span>
        <span style={{ fontWeight: 700 }}>{payload[0].value}</span>
      </div>
    );
  }
  return null;
};

const HeartIcon = ({ beating }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="#ff3c50"
    style={{
      display: "inline-block", marginRight: "8px", verticalAlign: "middle",
      transform: beating ? "scale(1.35)" : "scale(1)",
      transition: "transform 0.1s ease",
      filter: beating ? "drop-shadow(0 0 8px #ff3c50)" : "none",
    }}>
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
  </svg>
);

const StatCard = ({ label, value, unit, accent, sub }) => (
  <div style={{
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.07)",
    borderRadius: "16px",
    padding: "24px 32px",
    flex: 1,
    minWidth: "160px",
    position: "relative",
    overflow: "hidden",
  }}>
    <div style={{
      position: "absolute", top: 0, left: 0, right: 0, height: "2px",
      background: accent, borderRadius: "16px 16px 0 0",
    }} />
    <div style={{
      fontFamily: "'DM Mono', monospace", fontSize: "11px",
      letterSpacing: "0.15em", color: "rgba(255,255,255,0.4)",
      textTransform: "uppercase", marginBottom: "10px",
    }}>{label}</div>
    <div style={{ display: "flex", alignItems: "baseline", gap: "6px" }}>
      <span style={{
        fontFamily: "'Syne', sans-serif", fontSize: "52px", fontWeight: 800,
        color: value === "—" ? "rgba(255,255,255,0.15)" : "#fff",
        lineHeight: 1, letterSpacing: "-3px",
      }}>{value}</span>
      {value !== "—" && (
        <span style={{
          fontFamily: "'DM Mono', monospace", fontSize: "13px",
          color: accent, fontWeight: 500,
        }}>{unit}</span>
      )}
    </div>
    {sub && (
      <div style={{
        marginTop: "8px", fontFamily: "'DM Mono', monospace",
        fontSize: "11px", color: "rgba(255,255,255,0.25)",
      }}>{sub}</div>
    )}
  </div>
);

const StatusBadge = ({ connected, fingerOn }) => {
  const label = !connected ? "DISCONNECTED" : !fingerOn ? "NO FINGER" : "MEASURING";
  const color = !connected ? "#555" : !fingerOn ? "#f5a623" : "#00e676";
  return (
    <div style={{
      display: "flex", alignItems: "center", gap: "8px",
      fontFamily: "'DM Mono', monospace", fontSize: "11px",
      letterSpacing: "0.12em", color,
    }}>
      <div style={{
        width: "7px", height: "7px", borderRadius: "50%",
        background: color, boxShadow: `0 0 8px ${color}`,
        animation: label === "MEASURING" ? "pulse-dot 1.5s ease infinite" : "none",
      }} />
      {label}
    </div>
  );
};

export default function App() {
  const [graphData, setGraphData] = useState([]);
  const [bpm, setBpm] = useState(null);
  const [spo2, setSpo2] = useState(null);
  const [connected, setConnected] = useState(false);
  const [fingerOn, setFingerOn] = useState(false);
  const [beating, setBeating] = useState(false);
  const prevBpm = useRef(null);
  const tickRef = useRef(0);
  const wsRef = useRef(null);

  const connect = () => {
    // Clean up existing connection
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
    }

    const ws = new WebSocket("ws://192.168.4.1:81");
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      console.log("WebSocket connected");
    };

    ws.onclose = () => {
      setConnected(false);
      setFingerOn(false);
      console.log("WebSocket closed — retrying in 2s...");
      // Auto-reconnect after 2 seconds
      setTimeout(() => connect(), 2000);
    };

    ws.onerror = () => {
      ws.close();
    };

    ws.onmessage = (event) => {
      try {
        const d = JSON.parse(event.data);
        const validBpm  = d.validHR   && d.bpm  > 0 && d.bpm  !== -1;
        const validSpo2 = d.validSpO2 && d.spo2 > 0 && d.spo2 !== -1;
        const hasFingerIR = d.ir > 50000;

        setFingerOn(hasFingerIR);

        if (validBpm) {
          setBpm(d.bpm);
          if (d.bpm !== prevBpm.current) {
            setBeating(true);
            setTimeout(() => setBeating(false), 120);
            prevBpm.current = d.bpm;
          }
        } else {
          setBpm(null);
        }

        setSpo2(validSpo2 ? d.spo2 : null);

        if (validBpm && hasFingerIR) {
          const tick = tickRef.current++;
          setGraphData((prev) => {
            const next = [...prev, { tick, bpm: d.bpm }];
            return next.length > 80 ? next.slice(-80) : next;
          });
        }
      } catch (e) {
        console.error("JSON parse error:", e);
      }
    };
  };

  useEffect(() => {
    connect();
    return () => {
      if (wsRef.current) {
        wsRef.current.onclose = null;
        wsRef.current.close();
      }
    };
  }, []);

  const bpmDisplay  = bpm  !== null ? bpm  : "—";
  const spo2Display = spo2 !== null ? spo2 : "—";
  const bpmValues   = graphData.map((d) => d.bpm);
  const minBpm = bpmValues.length ? Math.max(30,  Math.min(...bpmValues) - 15) : 40;
  const maxBpm = bpmValues.length ? Math.min(200, Math.max(...bpmValues) + 15) : 120;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Syne:wght@700;800&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html, body, #root {
          width: 100%; height: 100%;
          background: #08080d;
          color: #fff;
        }
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%       { opacity: 0.4; transform: scale(0.65); }
        }
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .app {
          width: 100vw; min-height: 100vh;
          display: flex; flex-direction: column;
          padding: 36px 48px;
          animation: fadeUp 0.5s ease both;
        }
        .header {
          display: flex; align-items: center;
          justify-content: space-between;
          margin-bottom: 36px;
        }
        .title {
          font-family: 'Syne', sans-serif;
          font-size: 22px; font-weight: 800;
          letter-spacing: -0.03em;
          color: rgba(255,255,255,0.92);
        }
        .title span { color: #ff3c50; }
        .stats-row {
          display: flex; gap: 16px;
          margin-bottom: 28px;
          flex-wrap: wrap;
        }
        .graph-card {
          flex: 1;
          background: rgba(255,255,255,0.02);
          border: 1px solid rgba(255,255,255,0.06);
          border-radius: 20px;
          padding: 28px 24px 16px;
          display: flex; flex-direction: column;
        }
        .graph-label {
          font-family: 'DM Mono', monospace;
          font-size: 11px; letter-spacing: 0.14em;
          color: rgba(255,255,255,0.28);
          text-transform: uppercase; margin-bottom: 20px;
        }
        .no-data {
          flex: 1; display: flex;
          align-items: center; justify-content: center;
          font-family: 'DM Mono', monospace;
          font-size: 13px; color: rgba(255,255,255,0.13);
          letter-spacing: 0.1em; min-height: 260px;
        }
        .footer {
          margin-top: 20px;
          font-family: 'DM Mono', monospace;
          font-size: 11px; color: rgba(255,255,255,0.12);
          text-align: center; letter-spacing: 0.08em;
        }
      `}</style>

      <div className="app">
        <div className="header">
          <div className="title">
            <HeartIcon beating={beating} />
            <span>Pulse</span>Monitor
          </div>
          <StatusBadge connected={connected} fingerOn={fingerOn} />
        </div>

        <div className="stats-row">
          <StatCard
            label="Heart Rate" value={bpmDisplay} unit="bpm" accent="#ff3c50"
            sub={bpm ? "current reading" : fingerOn ? "calibrating..." : "place finger on sensor"}
          />
          <StatCard
            label="SpO₂" value={spo2Display} unit="%" accent="#00c2ff"
            sub={spo2 ? "blood oxygen" : "awaiting signal"}
          />
          {bpmValues.length > 0 && (
            <StatCard
              label="Session Avg"
              value={Math.round(bpmValues.reduce((a, b) => a + b, 0) / bpmValues.length)}
              unit="bpm" accent="#a78bfa"
              sub={`over ${bpmValues.length} readings`}
            />
          )}
        </div>

        <div className="graph-card">
          <div className="graph-label">BPM over time — last 80 readings</div>
          {graphData.length < 3 ? (
            <div className="no-data">
              {fingerOn ? "collecting data..." : "waiting for finger placement"}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%" minHeight={260}>
              <AreaChart data={graphData} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="bpmGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#ff3c50" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ff3c50" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="tick" hide={true} />
                <YAxis
                  domain={[minBpm, maxBpm]}
                  tick={{ fontFamily: "'DM Mono', monospace", fontSize: 11, fill: "rgba(255,255,255,0.3)" }}
                  tickLine={false} axisLine={false}
                  label={{
                    value: "BPM", angle: -90, position: "insideLeft", offset: 14,
                    style: { fontFamily: "'DM Mono', monospace", fontSize: 10, fill: "rgba(255,255,255,0.2)", letterSpacing: "0.1em" },
                  }}
                />
                <Tooltip content={<CustomTooltip />} />
                {bpm && (
                  <ReferenceLine y={bpm} stroke="rgba(255,60,80,0.25)" strokeDasharray="4 4"
                    label={{
                      value: `${bpm} bpm`, position: "right",
                      style: { fontFamily: "'DM Mono', monospace", fontSize: 10, fill: "rgba(255,60,80,0.55)" },
                    }}
                  />
                )}
                <Area
                  type="monotone" dataKey="bpm"
                  stroke="#ff3c50" strokeWidth={2}
                  fill="url(#bpmGrad)" dot={false}
                  activeDot={{ r: 4, fill: "#ff3c50", stroke: "#08080d", strokeWidth: 2 }}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="footer">ESP32 · MAX30102 · WebSocket :81 · 192.168.4.1</div>
      </div>
    </>
  );
}