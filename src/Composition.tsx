import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Series,
  OffthreadVideo,
  staticFile,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/PlusJakartaSans";

const { fontFamily } = loadFont();

// ─── Design tokens ────────────────────────────────────────────────────────────
const C = {
  orange: "#F28500",
  orangeLight: "#FFBC6B",
  orangeDark: "#B76502",
  bg: "#080C14",
  bgMid: "#0D1420",
  bgCard: "#111827",
  white: "#FFFFFF",
  textMuted: "rgba(255,255,255,0.55)",
  textDim: "rgba(255,255,255,0.30)",
  red: "#E53E3E",
  amber: "#D97706",
  green: "#16A34A",
  border: "rgba(255,255,255,0.08)",
};

// ─── Video background ─────────────────────────────────────────────────────────
// Renders a Leonardo-generated clip full-screen under the text overlay.
// Falls back silently to nothing if the file hasn't been generated yet.

// List of scene IDs that have a video file ready in public/.
// Add more IDs here as you download/generate clips.
const READY_SCENES = new Set(["01-hook"]);

const SceneVideo: React.FC<{ sceneId: string; opacity?: number }> = ({
  sceneId,
  opacity = 0.45,
}) => {
  if (!READY_SCENES.has(sceneId)) return null;
  const src = staticFile(`bg-scene-${sceneId}.mp4`);
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <OffthreadVideo
        src={src}
        style={{ width: "100%", height: "100%", objectFit: "cover", opacity }}
        volume={0}
        startFrom={0}
      />
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(8,12,20,0.30) 0%, rgba(8,12,20,0.75) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

// ─── Shared helpers ───────────────────────────────────────────────────────────

const useFade = (startFrame: number, duration = 20) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [startFrame, startFrame + duration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
};

const usePop = (startFrame: number, damping = 180) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ fps, frame: frame - startFrame, config: { damping } });
};

// ─── Background with subtle grid ─────────────────────────────────────────────

const SceneBg: React.FC<{ accent?: boolean }> = ({ accent = false }) => (
  <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
    {/* Grid */}
    <AbsoluteFill>
      {Array.from({ length: 10 }).map((_, i) => (
        <div
          key={`h${i}`}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: `${(i + 1) * (100 / 11)}%`,
            height: 1,
            background: "rgba(255,255,255,0.03)",
          }}
        />
      ))}
      {Array.from({ length: 16 }).map((_, i) => (
        <div
          key={`v${i}`}
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${(i + 1) * (100 / 17)}%`,
            width: 1,
            background: "rgba(255,255,255,0.025)",
          }}
        />
      ))}
    </AbsoluteFill>
    {/* Orange glow top-left */}
    {accent && (
      <div
        style={{
          position: "absolute",
          width: 800,
          height: 800,
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(242,133,0,0.10) 0%, transparent 65%)",
          top: -200,
          left: -200,
        }}
      />
    )}
    {/* Subtle bottom gradient */}
    <div
      style={{
        position: "absolute",
        bottom: 0,
        left: 0,
        right: 0,
        height: 200,
        background: "linear-gradient(to top, rgba(242,133,0,0.04), transparent)",
      }}
    />
  </AbsoluteFill>
);

// ─── Orange accent bar ────────────────────────────────────────────────────────

const AccentBar: React.FC<{ progress: number; style?: React.CSSProperties }> = ({
  progress,
  style,
}) => (
  <div
    style={{
      height: 4,
      width: `${progress * 100}%`,
      background: `linear-gradient(90deg, ${C.orange}, ${C.orangeLight})`,
      borderRadius: 2,
      ...style,
    }}
  />
);

// ─── Word-by-word text reveal ─────────────────────────────────────────────────

const RevealText: React.FC<{
  text: string;
  startFrame: number;
  framesPerWord?: number;
  style?: React.CSSProperties;
  highlightWords?: string[];
}> = ({ text, startFrame, framesPerWord = 4, style, highlightWords = [] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(" ");

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.25em", ...style }}>
      {words.map((word, i) => {
        const wordFrame = startFrame + i * framesPerWord;
        const s = spring({
          fps,
          frame: frame - wordFrame,
          config: { damping: 200, stiffness: 120 },
        });
        const opacity = interpolate(frame - wordFrame, [0, 8], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const isHighlight = highlightWords.includes(word.replace(/[.,—?!]/g, ""));
        return (
          <span
            key={i}
            style={{
              opacity,
              transform: `translateY(${interpolate(s, [0, 1], [20, 0])}px)`,
              display: "inline-block",
              color: isHighlight ? C.orange : "inherit",
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};

// ─── Stat / callout pill ──────────────────────────────────────────────────────

const StatPill: React.FC<{
  label: string;
  value: string;
  color?: string;
  startFrame: number;
}> = ({ label, value, color = C.orange, startFrame }) => {
  const s = usePop(startFrame);
  const op = useFade(startFrame, 10);
  return (
    <div
      style={{
        opacity: op,
        transform: `scale(${s})`,
        background: C.bgCard,
        border: `1px solid ${color}44`,
        borderLeft: `3px solid ${color}`,
        borderRadius: 12,
        padding: "20px 28px",
        display: "flex",
        flexDirection: "column",
        gap: 4,
      }}
    >
      <div
        style={{
          fontSize: 36,
          fontWeight: 800,
          color,
          fontFamily,
          lineHeight: 1,
        }}
      >
        {value}
      </div>
      <div style={{ fontSize: 16, color: C.textMuted, fontFamily, fontWeight: 500 }}>
        {label}
      </div>
    </div>
  );
};

// ─── UI Mockup: Checklist ─────────────────────────────────────────────────────

const ChecklistMockup: React.FC<{ startFrame: number }> = ({ startFrame }) => {
  const items = [
    { label: "Visual inspection — chain links", done: true },
    { label: "Load test certificate current", done: true },
    { label: "Hook latch condition", done: true },
    { label: "WLL tag attached and legible", done: false },
    { label: "Corrosion or deformation check", done: false },
  ];
  const frame = useCurrentFrame();

  return (
    <div
      style={{
        background: C.bgCard,
        border: `1px solid ${C.border}`,
        borderRadius: 16,
        overflow: "hidden",
        width: 540,
        fontFamily,
      }}
    >
      {/* Header */}
      <div
        style={{
          background: C.orange,
          padding: "14px 24px",
          fontSize: 14,
          fontWeight: 700,
          color: "#fff",
          letterSpacing: "0.05em",
          textTransform: "uppercase",
        }}
      >
        Chain Sling Inspection — Asset #CS-0042
      </div>
      {items.map((item, i) => {
        const itemFrame = startFrame + i * 8;
        const op = interpolate(frame - itemFrame, [0, 12], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        return (
          <div
            key={i}
            style={{
              opacity: op,
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: "14px 24px",
              borderBottom: `1px solid ${C.border}`,
              background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)",
            }}
          >
            <div
              style={{
                width: 22,
                height: 22,
                borderRadius: 6,
                border: item.done ? "none" : `2px solid ${C.border}`,
                background: item.done ? C.green : "transparent",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {item.done && (
                <svg width="13" height="10" viewBox="0 0 13 10" fill="none">
                  <path d="M1 5l3.5 3.5L12 1" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>
            <div style={{ fontSize: 15, color: item.done ? C.textMuted : C.white, fontWeight: 500 }}>
              {item.label}
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ─── UI Mockup: Asset card ────────────────────────────────────────────────────

const AssetCard: React.FC<{ startFrame: number }> = ({ startFrame }) => {
  const s = usePop(startFrame, 160);
  const op = useFade(startFrame, 12);
  const frame = useCurrentFrame();

  const statusBadge = (label: string, color: string) => (
    <span
      style={{
        background: `${color}22`,
        border: `1px solid ${color}55`,
        color,
        borderRadius: 6,
        padding: "3px 10px",
        fontSize: 13,
        fontWeight: 700,
        fontFamily,
      }}
    >
      {label}
    </span>
  );

  return (
    <div
      style={{
        opacity: op,
        transform: `scale(${s})`,
        background: C.bgCard,
        border: `1px solid ${C.border}`,
        borderRadius: 16,
        padding: "28px 32px",
        width: 500,
        fontFamily,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 12, color: C.textDim, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 4 }}>Asset ID</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: C.white }}>WR-2847</div>
        </div>
        {statusBadge("COMPLIANT", C.green)}
      </div>
      <div style={{ fontSize: 16, fontWeight: 600, color: C.white, marginBottom: 20 }}>
        Wire Rope Sling — 4-Leg — 6.3t WLL
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px 24px" }}>
        {[
          ["Last Inspection", "14 May 2025"],
          ["Next Due", "14 Nov 2025"],
          ["Cert Expires", "30 Jun 2026"],
          ["Location", "Crane Bay 3"],
        ].map(([label, value], i) => {
          const itemOp = interpolate(frame - (startFrame + 10 + i * 6), [0, 12], [0, 1], {
            extrapolateLeft: "clamp", extrapolateRight: "clamp",
          });
          return (
            <div key={label} style={{ opacity: itemOp }}>
              <div style={{ fontSize: 11, color: C.textDim, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 2 }}>{label}</div>
              <div style={{ fontSize: 15, fontWeight: 600, color: C.white }}>{value}</div>
            </div>
          );
        })}
      </div>
      <div style={{
        marginTop: 20,
        padding: "10px 16px",
        background: `${C.orange}18`,
        border: `1px solid ${C.orange}44`,
        borderRadius: 8,
        fontSize: 13,
        color: C.orange,
        fontWeight: 600,
        opacity: interpolate(frame - (startFrame + 30), [0, 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
      }}>
        ✓ All records verified — 12 inspections on file
      </div>
    </div>
  );
};

// ─── UI Mockup: Dashboard row ─────────────────────────────────────────────────

const DashboardRow: React.FC<{
  asset: string;
  status: "COMPLIANT" | "OVERDUE" | "DUE SOON";
  date: string;
  delay: number;
}> = ({ asset, status, date, delay }) => {
  const frame = useCurrentFrame();
  const op = interpolate(frame - delay, [0, 12], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const x = interpolate(frame - delay, [0, 16], [-30, 0], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  const color = status === "COMPLIANT" ? C.green : status === "OVERDUE" ? C.red : C.amber;

  return (
    <div
      style={{
        opacity: op,
        transform: `translateX(${x}px)`,
        display: "grid",
        gridTemplateColumns: "2fr 1fr 1fr",
        padding: "14px 24px",
        borderBottom: `1px solid ${C.border}`,
        fontFamily,
        alignItems: "center",
      }}
    >
      <div style={{ fontSize: 15, fontWeight: 600, color: C.white }}>{asset}</div>
      <span style={{
        display: "inline-block",
        background: `${color}22`,
        border: `1px solid ${color}55`,
        color,
        borderRadius: 6,
        padding: "3px 10px",
        fontSize: 12,
        fontWeight: 700,
        width: "fit-content",
      }}>
        {status}
      </span>
      <div style={{ fontSize: 14, color: C.textMuted }}>{date}</div>
    </div>
  );
};

const DashboardMockup: React.FC<{ startFrame: number }> = ({ startFrame }) => {
  const op = useFade(startFrame, 15);
  const rows = [
    { asset: "Chain Sling 4-Leg 2t WLL — CS-0042", status: "COMPLIANT" as const, date: "14 May 2025" },
    { asset: "Electric Chain Hoist 1t — EH-0198", status: "DUE SOON" as const, date: "20 Jun 2025" },
    { asset: "Wire Rope Sling 6.3t — WR-2847", status: "COMPLIANT" as const, date: "14 May 2025" },
    { asset: "Beam Clamp 3t — BC-0071", status: "OVERDUE" as const, date: "10 Apr 2025" },
    { asset: "Shackle 4.75t Bow — SH-1120", status: "COMPLIANT" as const, date: "01 Jun 2025" },
  ];

  return (
    <div style={{ opacity: op, width: 700, fontFamily, background: C.bgCard, border: `1px solid ${C.border}`, borderRadius: 16, overflow: "hidden" }}>
      {/* Header */}
      <div style={{ padding: "16px 24px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: C.white }}>Fleet Compliance Dashboard</div>
        <div style={{ display: "flex", gap: 8 }}>
          {[{ label: "12 Compliant", color: C.green }, { label: "3 Overdue", color: C.red }, { label: "2 Due Soon", color: C.amber }].map(({ label, color }) => (
            <span key={label} style={{ fontSize: 12, color, fontWeight: 600, background: `${color}18`, border: `1px solid ${color}44`, borderRadius: 6, padding: "3px 10px" }}>{label}</span>
          ))}
        </div>
      </div>
      {/* Column headers */}
      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", padding: "10px 24px", background: "rgba(255,255,255,0.03)" }}>
        {["Asset", "Status", "Last Inspected"].map(h => (
          <div key={h} style={{ fontSize: 11, color: C.textDim, textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 600 }}>{h}</div>
        ))}
      </div>
      {rows.map((r, i) => <DashboardRow key={r.asset} {...r} delay={startFrame + 10 + i * 8} />)}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// SCENES
// ═══════════════════════════════════════════════════════════════════════════════

// Scene 1 — Hook (90 frames / 3s)
const SceneHook: React.FC = () => {
  const frame = useCurrentFrame();
  const barProgress = interpolate(frame, [0, 85], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <SceneBg accent />
      <SceneVideo sceneId="01-hook" opacity={0.40} />
      <AbsoluteFill style={{ padding: "80px 120px", flexDirection: "column", justifyContent: "center", gap: 32 }}>
        {/* Eyebrow */}
        <div style={{ opacity: useFade(5, 15), display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 32, height: 3, background: C.orange, borderRadius: 2 }} />
          <div style={{ fontSize: 14, letterSpacing: "0.12em", color: C.orange, fontWeight: 700, textTransform: "uppercase" }}>
            Regatta Registers
          </div>
        </div>
        {/* Main heading */}
        <RevealText
          text="Every day, lifting equipment and critical assets are put to work."
          startFrame={8}
          framesPerWord={3}
          highlightWords={["lifting", "equipment", "critical", "assets"]}
          style={{
            fontSize: 72,
            fontWeight: 800,
            color: C.white,
            lineHeight: "1.1",
            maxWidth: 1100,
          }}
        />
        {/* Sub */}
        <div style={{ opacity: useFade(50, 20), fontSize: 26, color: C.textMuted, fontWeight: 400 }}>
          On sites just like this.
        </div>
      </AbsoluteFill>
      {/* Bottom bar */}
      <div style={{ position: "absolute", bottom: 0, left: 0, right: 0 }}>
        <AccentBar progress={barProgress} />
      </div>
    </AbsoluteFill>
  );
};

// Scene 2 — Problem (90 frames / 3s)
const SceneProblem: React.FC = () => {
  return (
    <AbsoluteFill style={{ fontFamily }}>
      <SceneBg />
      <SceneVideo sceneId="02-problem" opacity={0.35} />
      {/* Red tint overlay */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(229,62,62,0.06) 0%, transparent 70%)" }} />
      <AbsoluteFill style={{ padding: "80px 120px", flexDirection: "column", justifyContent: "center", gap: 40 }}>
        <RevealText
          text="But when something goes wrong —"
          startFrame={5}
          framesPerWord={5}
          style={{ fontSize: 52, fontWeight: 600, color: C.textMuted }}
        />
        <RevealText
          text="can you prove every asset was inspected, registered, and safe to use?"
          startFrame={25}
          framesPerWord={4}
          highlightWords={["inspected,", "registered,", "safe"]}
          style={{
            fontSize: 74,
            fontWeight: 800,
            color: C.white,
            lineHeight: "1.15",
            maxWidth: 1400,
          }}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Scene 3 — Pain points (100 frames)
const ScenePain: React.FC = () => {
  const frame = useCurrentFrame();

  const lines = [
    { text: "Overdue inspections.", color: C.red, frame: 5 },
    { text: "Missing records.", color: C.amber, frame: 28 },
    { text: "Non-compliant lifting gear still in service.", color: C.red, frame: 51 },
  ];

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <SceneBg />
      <SceneVideo sceneId="03-pain" opacity={0.38} />
      <AbsoluteFill style={{ padding: "80px 120px", flexDirection: "column", justifyContent: "center", gap: 28 }}>
        <div style={{ opacity: useFade(0, 12), fontSize: 14, letterSpacing: "0.12em", color: C.textDim, textTransform: "uppercase", fontWeight: 600 }}>
          The reality
        </div>
        {lines.map(({ text, color, frame: startF }) => {
          const op = interpolate(frame - startF, [0, 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const x = interpolate(frame - startF, [0, 16], [-40, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          return (
            <div key={text} style={{
              opacity: op,
              transform: `translateX(${x}px)`,
              display: "flex",
              alignItems: "center",
              gap: 20,
            }}>
              <div style={{ width: 6, height: 48, background: color, borderRadius: 3, flexShrink: 0 }} />
              <div style={{ fontSize: 56, fontWeight: 800, color: C.white }}>{text}</div>
            </div>
          );
        })}
        <div style={{
          opacity: interpolate(frame - 72, [0, 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          marginTop: 8,
          fontSize: 32,
          fontWeight: 700,
          color: C.red,
          letterSpacing: "0.02em",
        }}>
          Real consequences.
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Scene 4 — Solution intro (70 frames)
const SceneSolution: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const flash = interpolate(frame, [0, 8], [1, 0], { extrapolateRight: "clamp" });
  const barScale = spring({ fps, frame: frame - 5, config: { damping: 160 } });

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <SceneBg accent />
      <SceneVideo sceneId="04-solution" opacity={0.40} />
      {/* Flash */}
      <AbsoluteFill style={{ background: `rgba(242,133,0,${flash * 0.3})` }} />
      <AbsoluteFill style={{ padding: "80px 120px", flexDirection: "column", justifyContent: "center", gap: 24 }}>
        {/* Animated underline */}
        <div style={{ transform: `scaleX(${barScale})`, transformOrigin: "left", width: 80, height: 4, background: C.orange, borderRadius: 2, marginBottom: 8 }} />
        <RevealText
          text="Regatta Registers changes that."
          startFrame={8}
          framesPerWord={6}
          highlightWords={["Regatta", "Registers"]}
          style={{ fontSize: 88, fontWeight: 900, color: C.white, lineHeight: 1.05 }}
        />
        <div style={{
          opacity: interpolate(frame - 38, [0, 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          fontSize: 24,
          color: C.textMuted,
          fontWeight: 400,
          maxWidth: 700,
        }}>
          The complete asset inspection and compliance platform — built for the field.
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Scene 5 — Feature: Inspections (110 frames)
const SceneInspections: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <SceneBg />
      <SceneVideo sceneId="05-inspections" opacity={0.38} />
      <AbsoluteFill style={{ padding: "64px 120px", gap: 0, display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        {/* Left: copy */}
        <div style={{ maxWidth: 680, display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ opacity: useFade(5, 12), fontSize: 13, letterSpacing: "0.12em", color: C.orange, textTransform: "uppercase", fontWeight: 700, display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 24, height: 2, background: C.orange }} /> Feature 01
          </div>
          <RevealText
            text="Inspect lifting equipment in the field."
            startFrame={8}
            framesPerWord={5}
            highlightWords={["lifting", "equipment", "field."]}
            style={{ fontSize: 58, fontWeight: 800, color: C.white, lineHeight: 1.15 }}
          />
          <RevealText
            text="Chain slings, hoists, wire ropes — guided digital checklists built to industry standards."
            startFrame={36}
            framesPerWord={3}
            highlightWords={["industry", "standards."]}
            style={{ fontSize: 22, color: C.textMuted, lineHeight: 1.6 }}
          />
        </div>
        {/* Right: checklist mockup */}
        <div style={{ opacity: useFade(20, 20), transform: `translateX(${interpolate(frame, [20, 50], [60, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)` }}>
          <ChecklistMockup startFrame={30} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Scene 6 — Feature: Scan & history (100 frames)
const SceneScan: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <SceneBg />
      <SceneVideo sceneId="06-scan" opacity={0.38} />
      <AbsoluteFill style={{ padding: "64px 120px", display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        {/* Left: asset card */}
        <div style={{ transform: `translateX(${interpolate(frame, [5, 30], [-60, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)` }}>
          <AssetCard startFrame={10} />
        </div>
        {/* Right: copy */}
        <div style={{ maxWidth: 640, display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ opacity: useFade(5, 12), fontSize: 13, letterSpacing: "0.12em", color: C.orange, textTransform: "uppercase", fontWeight: 700, display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 24, height: 2, background: C.orange }} /> Feature 02
          </div>
          <RevealText
            text="Scan any asset. Get its full history instantly."
            startFrame={10}
            framesPerWord={5}
            highlightWords={["full", "history", "instantly."]}
            style={{ fontSize: 58, fontWeight: 800, color: C.white, lineHeight: 1.15 }}
          />
          <RevealText
            text="Last inspection date. Certification status. Compliance history. All at a glance."
            startFrame={40}
            framesPerWord={3}
            style={{ fontSize: 22, color: C.textMuted, lineHeight: 1.6 }}
          />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Scene 7 — Feature: Dashboard (110 frames)
const SceneDashboard: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <SceneBg />
      <SceneVideo sceneId="07-dashboard" opacity={0.35} />
      <AbsoluteFill style={{ padding: "64px 80px", flexDirection: "column", gap: 40 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ opacity: useFade(5, 12), fontSize: 13, letterSpacing: "0.12em", color: C.orange, textTransform: "uppercase", fontWeight: 700, display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 24, height: 2, background: C.orange }} /> Feature 03
          </div>
          <RevealText
            text="Every asset. Every status. Your entire fleet — in real time."
            startFrame={8}
            framesPerWord={4}
            highlightWords={["Every", "real", "time."]}
            style={{ fontSize: 56, fontWeight: 800, color: C.white, lineHeight: 1.15, maxWidth: 1100 }}
          />
        </div>
        {/* Dashboard mockup */}
        <div style={{ opacity: useFade(25, 18), transform: `translateY(${interpolate(frame, [25, 55], [40, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)` }}>
          <DashboardMockup startFrame={30} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Scene 8 — No spreadsheets (70 frames)
const SceneNoSpreadsheets: React.FC = () => {
  const frame = useCurrentFrame();
  const strikeWidth = interpolate(frame - 15, [0, 25], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <SceneBg accent />
      <SceneVideo sceneId="08-no-spreadsheets" opacity={0.38} />
      <AbsoluteFill style={{ padding: "80px 120px", flexDirection: "column", justifyContent: "center", gap: 32 }}>
        {/* Struck-through old way */}
        <div style={{ opacity: useFade(5, 12), position: "relative", display: "inline-block" }}>
          <div style={{ fontSize: 52, fontWeight: 700, color: C.textDim }}>
            Spreadsheets. Chasing people. Paper records.
          </div>
          <div style={{
            position: "absolute",
            top: "50%",
            left: 0,
            height: 4,
            width: `${strikeWidth}%`,
            background: C.red,
            borderRadius: 2,
          }} />
        </div>
        {/* New way */}
        <RevealText
          text="No spreadsheets. No chasing people. No guesswork."
          startFrame={30}
          framesPerWord={4}
          highlightWords={["No", "No", "No"]}
          style={{ fontSize: 68, fontWeight: 900, color: C.white, lineHeight: 1.15 }}
        />
        <div style={{
          opacity: interpolate(frame - 55, [0, 15], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
          display: "flex", gap: 16, marginTop: 8,
        }}>
          <StatPill label="Faster than paper" value="10×" color={C.orange} startFrame={55} />
          <StatPill label="Compliance visibility" value="100%" color={C.green} startFrame={62} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Scene 9 — Reports (80 frames)
const SceneReports: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const reportSlide = spring({ fps, frame: frame - 20, config: { damping: 160 } });

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <SceneBg />
      <SceneVideo sceneId="09-reports" opacity={0.35} />
      <AbsoluteFill style={{ padding: "64px 120px", display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ maxWidth: 700, display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ opacity: useFade(5, 12), fontSize: 13, letterSpacing: "0.12em", color: C.orange, textTransform: "uppercase", fontWeight: 700, display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 24, height: 2, background: C.orange }} /> Feature 04
          </div>
          <RevealText
            text="Generate a full compliance report in seconds."
            startFrame={8}
            framesPerWord={5}
            highlightWords={["full", "compliance", "seconds."]}
            style={{ fontSize: 58, fontWeight: 800, color: C.white, lineHeight: 1.15 }}
          />
          <RevealText
            text="Audit-ready. Every time."
            startFrame={40}
            framesPerWord={6}
            highlightWords={["Audit-ready."]}
            style={{ fontSize: 32, color: C.textMuted, lineHeight: 1.6, fontWeight: 600 }}
          />
        </div>
        {/* Report mockup */}
        <div style={{
          opacity: useFade(20, 15),
          transform: `translateY(${interpolate(reportSlide, [0, 1], [50, 0])}px)`,
          background: C.bgCard,
          border: `1px solid ${C.border}`,
          borderTop: `4px solid ${C.orange}`,
          borderRadius: 16,
          padding: "28px 32px",
          width: 420,
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.orange, textTransform: "uppercase", letterSpacing: "0.08em" }}>Compliance Report</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: C.white }}>Monthly Asset Audit — June 2025</div>
          {[
            { label: "Total Assets Inspected", value: "47", color: C.white },
            { label: "Compliant", value: "44", color: C.green },
            { label: "Requires Action", value: "3", color: C.amber },
            { label: "Certificate Status", value: "Current", color: C.green },
          ].map(({ label, value, color }, i) => {
            const rowOp = interpolate(frame - (28 + i * 6), [0, 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (
              <div key={label} style={{ opacity: rowOp, display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 10, borderBottom: `1px solid ${C.border}` }}>
                <div style={{ fontSize: 14, color: C.textMuted }}>{label}</div>
                <div style={{ fontSize: 16, fontWeight: 700, color }}>{value}</div>
              </div>
            );
          })}
          <div style={{
            opacity: interpolate(frame - 55, [0, 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            background: `${C.orange}18`,
            border: `1px solid ${C.orange}44`,
            borderRadius: 8,
            padding: "10px 16px",
            fontSize: 13,
            color: C.orange,
            fontWeight: 600,
            textAlign: "center",
          }}>
            PDF Export Ready — Audit Ready
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Scene 10 — Industries (80 frames)
const SceneIndustries: React.FC = () => {
  const frame = useCurrentFrame();

  const industries = [
    { name: "Lifting Equipment", icon: "⛓️" },
    { name: "Mining", icon: "⛏️" },
    { name: "Construction", icon: "🏗️" },
    { name: "Industrial Services", icon: "🔩" },
  ];

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <SceneBg accent />
      <SceneVideo sceneId="10-industries" opacity={0.45} />
      <AbsoluteFill style={{ padding: "64px 120px", flexDirection: "column", justifyContent: "center", gap: 48 }}>
        <RevealText
          text="Built for any industry where compliance is non-negotiable."
          startFrame={5}
          framesPerWord={4}
          highlightWords={["compliance", "non-negotiable."]}
          style={{ fontSize: 60, fontWeight: 800, color: C.white, lineHeight: 1.2, maxWidth: 1100 }}
        />
        <div style={{ display: "flex", gap: 24 }}>
          {industries.map(({ name, icon }, i) => {
            const op = interpolate(frame - (28 + i * 8), [0, 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            const y = interpolate(frame - (28 + i * 8), [0, 16], [30, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (
              <div key={name} style={{
                opacity: op,
                transform: `translateY(${y}px)`,
                background: C.bgCard,
                border: `1px solid ${C.border}`,
                borderBottom: `3px solid ${C.orange}`,
                borderRadius: 12,
                padding: "24px 28px",
                display: "flex",
                flexDirection: "column",
                gap: 10,
                flex: 1,
              }}>
                <div style={{ fontSize: 36 }}>{icon}</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: C.white }}>{name}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Scene 11 — CTA (90 frames)
const SceneCTA: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const ringScale = spring({ fps, frame, config: { damping: 120, stiffness: 60 } });
  const ring2Scale = spring({ fps, frame: frame - 10, config: { damping: 120, stiffness: 60 } });

  return (
    <AbsoluteFill style={{ fontFamily }}>
      <SceneBg accent />
      <SceneVideo sceneId="11-cta" opacity={0.45} />
      {/* Concentric rings */}
      {[ringScale, ring2Scale].map((s, i) => (
        <div key={i} style={{
          position: "absolute",
          width: 700 + i * 200,
          height: 700 + i * 200,
          borderRadius: "50%",
          border: `1px solid rgba(242,133,0,${0.12 - i * 0.04})`,
          top: "50%",
          left: "50%",
          transform: `translate(-50%, -50%) scale(${s})`,
        }} />
      ))}
      <AbsoluteFill style={{ padding: "80px 120px", flexDirection: "column", justifyContent: "center", alignItems: "flex-start", gap: 24 }}>
        {/* Logo wordmark */}
        <div style={{ opacity: useFade(5, 15), display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <div style={{ width: 4, height: 48, background: C.orange, borderRadius: 2 }} />
          <div>
            <div style={{ fontSize: 14, letterSpacing: "0.15em", color: C.orange, fontWeight: 700, textTransform: "uppercase" }}>Regatta Registers</div>
            <div style={{ fontSize: 11, color: C.textDim, letterSpacing: "0.08em", textTransform: "uppercase" }}>Asset Inspection & Compliance</div>
          </div>
        </div>
        <RevealText
          text="Every asset. Every inspection. Every time."
          startFrame={12}
          framesPerWord={5}
          highlightWords={["Every", "Every", "Every"]}
          style={{ fontSize: 80, fontWeight: 900, color: C.white, lineHeight: 1.1, maxWidth: 1000 }}
        />
        <div style={{ opacity: useFade(45, 20), fontSize: 24, color: C.textMuted, fontWeight: 400 }}>
          Start your free trial today.
        </div>
        {/* URL badge */}
        <div style={{
          opacity: useFade(55, 18),
          transform: `scale(${usePop(55, 170)})`,
          background: C.orange,
          borderRadius: 12,
          padding: "18px 40px",
          fontSize: 22,
          fontWeight: 800,
          color: "#fff",
          letterSpacing: "0.02em",
          marginTop: 8,
        }}>
          regattaregisters.com.au
        </div>
        {/* Three pillars */}
        <div style={{
          opacity: useFade(65, 18),
          display: "flex",
          gap: 32,
          marginTop: 16,
        }}>
          {["No contracts", "Free 14-day trial", "Field-ready on day one"].map(t => (
            <div key={t} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: C.orange }} />
              <div style={{ fontSize: 15, color: C.textMuted, fontWeight: 500 }}>{t}</div>
            </div>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ═══════════════════════════════════════════════════════════════════════════════
// ROOT COMPOSITION
// ═══════════════════════════════════════════════════════════════════════════════

export const RegattaPromo: React.FC = () => {
  return (
    <Series>
      <Series.Sequence durationInFrames={90}>
        <SceneHook />
      </Series.Sequence>
      <Series.Sequence durationInFrames={90}>
        <SceneProblem />
      </Series.Sequence>
      <Series.Sequence durationInFrames={100}>
        <ScenePain />
      </Series.Sequence>
      <Series.Sequence durationInFrames={70}>
        <SceneSolution />
      </Series.Sequence>
      <Series.Sequence durationInFrames={110}>
        <SceneInspections />
      </Series.Sequence>
      <Series.Sequence durationInFrames={100}>
        <SceneScan />
      </Series.Sequence>
      <Series.Sequence durationInFrames={110}>
        <SceneDashboard />
      </Series.Sequence>
      <Series.Sequence durationInFrames={70}>
        <SceneNoSpreadsheets />
      </Series.Sequence>
      <Series.Sequence durationInFrames={80}>
        <SceneReports />
      </Series.Sequence>
      <Series.Sequence durationInFrames={80}>
        <SceneIndustries />
      </Series.Sequence>
      <Series.Sequence durationInFrames={90}>
        <SceneCTA />
      </Series.Sequence>
    </Series>
  );
};
