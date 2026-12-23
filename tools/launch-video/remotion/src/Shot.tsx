import { Video } from "@remotion/media";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { PAPER } from "./theme";

const KILN = "#15100C";

export const Shot: React.FC<{
  readonly src: string;
  readonly trimBefore?: number;
  readonly playbackRate?: number;
  readonly zoomFrom?: number;
  readonly zoomTo?: number;
  readonly fadeIn?: number;
  readonly fadeOut?: number;
  readonly dark?: boolean;
}> = ({
  src,
  trimBefore = 0,
  playbackRate = 1,
  zoomFrom = 1,
  zoomTo = 1.035,
  fadeIn = 12,
  fadeOut = 12,
  dark = false,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const opacityIn = interpolate(frame, [0, fadeIn], [fadeIn === 0 ? 1 : 0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const opacityOut = interpolate(
    frame,
    [durationInFrames - fadeOut, durationInFrames],
    [1, fadeOut === 0 ? 1 : 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const zoom = interpolate(frame, [0, durationInFrames], [zoomFrom, zoomTo], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  return (
    <AbsoluteFill
      style={{ backgroundColor: dark ? KILN : PAPER, overflow: "hidden" }}
    >
      <Video
        src={staticFile(src)}
        trimBefore={trimBefore}
        playbackRate={playbackRate}
        premountFor={fps}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          opacity: Math.min(opacityIn, opacityOut),
          scale: zoom,
        }}
      />
    </AbsoluteFill>
  );
};
