import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { INK, INK2, PAPER, SERIF, SANS, VERDIGRIS } from "./theme";

export const EndCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fade = (delay: number) =>
    interpolate(frame, [delay, delay + 0.45 * fps], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    });
  const rise = (delay: number) =>
    interpolate(frame, [delay, delay + 0.55 * fps], [22, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.spring({ damping: 16, stiffness: 120 }),
    });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: PAPER,
        justifyContent: "center",
        alignItems: "center",
        padding: 100,
      }}
    >
      <div
        style={{
          width: 72,
          height: 4,
          borderRadius: 99,
          backgroundColor: VERDIGRIS,
          marginBottom: 28,
          opacity: fade(0),
          scale: interpolate(frame, [0, 0.5 * fps], [0.4, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.spring({ damping: 14, stiffness: 140 }),
          }),
        }}
      />
      <div
        style={{
          fontFamily: SERIF,
          fontWeight: 600,
          fontSize: 84,
          color: INK,
          textAlign: "center",
          opacity: fade(0.08 * fps),
          translate: `0px ${rise(0.08 * fps)}px`,
        }}
      >
        Periodic Table
      </div>
      <div
        style={{
          marginTop: 14,
          fontFamily: SERIF,
          fontSize: 36,
          color: INK2,
          textAlign: "center",
          opacity: fade(0.28 * fps),
          translate: `0px ${rise(0.28 * fps)}px`,
        }}
      >
        118 elements. Finally alive.
      </div>
      <div
        style={{
          marginTop: 36,
          fontFamily: SANS,
          fontSize: 24,
          color: INK2,
          textAlign: "center",
          opacity: fade(0.5 * fps),
        }}
      >
        Every claim sourced · English & Tiếng Việt · Open source (MIT)
      </div>
      <div
        style={{
          marginTop: 18,
          fontFamily: SANS,
          fontSize: 22,
          color: VERDIGRIS,
          letterSpacing: "0.02em",
          opacity: fade(0.7 * fps),
        }}
      >
        moonymoonx/3d-builder-periodic-table
      </div>
    </AbsoluteFill>
  );
};
