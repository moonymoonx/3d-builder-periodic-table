import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { INK, INK2, PAPER, SERIF, VERDIGRIS } from "./theme";

export const KineticTitle: React.FC<{
  readonly kicker?: string;
  readonly line1: string;
  readonly line2?: string;
  readonly dark?: boolean;
}> = ({ kicker, line1, line2, dark = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ink = dark ? "#F2E8DA" : INK;
  const mute = dark ? "#B9AC9C" : INK2;

  const rise = (delay: number) =>
    interpolate(frame, [delay, delay + 0.55 * fps], [28, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.spring({ damping: 16, stiffness: 120 }),
    });
  const fade = (delay: number) =>
    interpolate(frame, [delay, delay + 0.4 * fps], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: dark ? "transparent" : PAPER,
        justifyContent: "center",
        alignItems: "center",
        padding: 80,
      }}
    >
      {kicker ? (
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
          {kicker}
        </div>
      ) : null}
      <div
        style={{
          fontFamily: SERIF,
          fontWeight: 600,
          fontSize: 92,
          lineHeight: 1.05,
          color: ink,
          textAlign: "center",
          opacity: fade(0.08 * fps),
          translate: `0px ${rise(0.08 * fps)}px`,
        }}
      >
        {line1}
      </div>
      {line2 ? (
        <div
          style={{
            marginTop: 18,
            fontFamily: SERIF,
            fontWeight: 500,
            fontSize: 56,
            color: mute,
            textAlign: "center",
            opacity: fade(0.28 * fps),
            translate: `0px ${rise(0.28 * fps)}px`,
          }}
        >
          {line2}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
