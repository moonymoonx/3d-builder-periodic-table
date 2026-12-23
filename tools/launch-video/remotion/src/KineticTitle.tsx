import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { INK, INK2, PAPER, SERIF, VERDIGRIS } from "./theme";

export const KineticTitle: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fade = (delay: number) =>
    interpolate(frame, [delay, delay + 0.38 * fps], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    });
  const rise = (delay: number) =>
    interpolate(frame, [delay, delay + 0.5 * fps], [26, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.spring({ damping: 16, stiffness: 120 }),
    });
  const out = interpolate(frame, [2.55 * fps, 3.25 * fps], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: PAPER,
        justifyContent: "center",
        alignItems: "center",
        opacity: out,
        padding: "0 80px",
      }}
    >
      <div
        style={{
          fontFamily: SERIF,
          fontSize: 22,
          letterSpacing: "0.18em",
          textTransform: "uppercase",
          color: VERDIGRIS,
          marginBottom: 22,
          opacity: fade(0),
          translate: `0px ${rise(0)}px`,
        }}
      >
        Periodic Table
      </div>
      <div
        style={{
          fontFamily: SERIF,
          fontWeight: 600,
          fontSize: 88,
          lineHeight: 1.05,
          color: INK,
          textAlign: "center",
          opacity: fade(0.08 * fps),
          translate: `0px ${rise(0.08 * fps)}px`,
        }}
      >
        118 elements.
      </div>
      <div
        style={{
          marginTop: 16,
          fontFamily: SERIF,
          fontSize: 48,
          color: INK2,
          textAlign: "center",
          opacity: fade(0.24 * fps),
          translate: `0px ${rise(0.24 * fps)}px`,
        }}
      >
        Finally alive.
      </div>
      <div
        style={{
          marginTop: 28,
          fontFamily: SERIF,
          fontSize: 30,
          color: INK2,
          textAlign: "center",
          maxWidth: 1280,
          lineHeight: 1.35,
          opacity: fade(0.42 * fps),
          translate: `0px ${rise(0.42 * fps)}px`,
        }}
      >
        All 118 elements—every orbital, every spectrum, every state of matter.
      </div>
    </AbsoluteFill>
  );
};
