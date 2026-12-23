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
    interpolate(frame, [delay, delay + 0.42 * fps], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    });
  const rise = (delay: number) =>
    interpolate(frame, [delay, delay + 0.52 * fps], [20, 0], {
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
        }}
      />
      <div
        style={{
          fontFamily: SERIF,
          fontWeight: 600,
          fontSize: 84,
          color: INK,
          textAlign: "center",
          opacity: fade(0.06 * fps),
          translate: `0px ${rise(0.06 * fps)}px`,
        }}
      >
        Periodic Table
      </div>
      <div
        style={{
          marginTop: 16,
          fontFamily: SERIF,
          fontSize: 32,
          color: INK2,
          textAlign: "center",
          maxWidth: 1200,
          lineHeight: 1.3,
          opacity: fade(0.22 * fps),
          translate: `0px ${rise(0.22 * fps)}px`,
        }}
      >
        All 118 elements—every orbital, every spectrum, every state of matter.
      </div>
      <div
        style={{
          marginTop: 28,
          fontFamily: SANS,
          fontSize: 24,
          color: INK2,
          textAlign: "center",
          opacity: fade(0.4 * fps),
        }}
      >
        Every claim sourced · English & Tiếng Việt · Open source (MIT)
      </div>
      <div
        style={{
          marginTop: 16,
          fontFamily: SANS,
          fontSize: 22,
          color: VERDIGRIS,
          opacity: fade(0.55 * fps),
        }}
      >
        moonymoonx/3d-builder-periodic-table
      </div>
    </AbsoluteFill>
  );
};
