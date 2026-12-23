import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile, useVideoConfig } from "remotion";
import { Caption } from "./Caption";
import { EndCard } from "./EndCard";
import { KineticTitle } from "./KineticTitle";
import { Shot } from "./Shot";
import { PAPER } from "./theme";

export const Launch: React.FC = () => {
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: PAPER }}>
      <Audio src={staticFile("soundtrack.wav")} premountFor={fps} />

      <Sequence
        name="Hook"
        durationInFrames={Math.round(3.3 * fps)}
        premountFor={fps}
      >
        <KineticTitle />
      </Sequence>

      <Sequence
        name="Living table"
        from={Math.round(2.8 * fps)}
        durationInFrames={Math.round(8.2 * fps)}
        premountFor={fps}
      >
        <Shot
          src="table.mp4"
          trimBefore={Math.round(0.2 * fps)}
          zoomFrom={1.0}
          zoomTo={1.03}
          fadeIn={14}
        />
        <Sequence durationInFrames={Math.round(5.4 * fps)} premountFor={fps}>
          <Caption
            label="Tap any of the 118. Each one opens this deep."
            bottom={188}
          />
        </Sequence>
      </Sequence>

      <Sequence
        name="Iron clouds"
        from={Math.round(10.5 * fps)}
        durationInFrames={Math.round(5.5 * fps)}
        premountFor={fps}
      >
        <Shot
          src="iron.mp4"
          trimBefore={Math.round(0.4 * fps)}
          zoomFrom={1.0}
          zoomTo={1.04}
        />
        <Caption
          label="All 118 elements — every orbital."
          bottom={88}
        />
      </Sequence>

      <Sequence
        name="Uranium"
        from={Math.round(15.5 * fps)}
        durationInFrames={Math.round(5.3 * fps)}
        premountFor={fps}
      >
        <Shot
          src="uranium.mp4"
          trimBefore={Math.round(0.15 * fps)}
          zoomFrom={1.02}
          zoomTo={1.055}
        />
        <Caption
          label="Every orbital. Uranium’s eight-lobed cloud is one of 118."
          bottom={88}
        />
      </Sequence>

      <Sequence
        name="Neon light"
        from={Math.round(20.3 * fps)}
        durationInFrames={Math.round(5.3 * fps)}
        premountFor={fps}
      >
        <Shot
          src="neon.mp4"
          trimBefore={Math.round(0.1 * fps)}
          zoomFrom={1.0}
          zoomTo={1.035}
          dark
        />
        <Caption
          label="Every spectrum. All 118 elements glow with their own light."
          dark
          bottom={156}
        />
      </Sequence>

      <Sequence
        name="Mercury"
        from={Math.round(25.1 * fps)}
        durationInFrames={Math.round(3.5 * fps)}
        premountFor={fps}
      >
        <Shot
          src="mercury.mp4"
          trimBefore={Math.round(0.25 * fps)}
          zoomFrom={1.0}
          zoomTo={1.04}
        />
        <Caption label="A real sample of every one of the 118." top={96} />
      </Sequence>

      <Sequence
        name="Phosphorus"
        from={Math.round(28.1 * fps)}
        durationInFrames={Math.round(3.4 * fps)}
        premountFor={fps}
      >
        <Shot
          src="phosphorus.mp4"
          trimBefore={Math.round(0.2 * fps)}
          zoomFrom={1.0}
          zoomTo={1.04}
        />
        <Caption label="Every state of matter, for every element." top={96} />
      </Sequence>

      <Sequence
        name="Forge"
        from={Math.round(31.0 * fps)}
        durationInFrames={Math.round(7.6 * fps)}
        premountFor={fps}
      >
        <Shot
          src="forge.mp4"
          trimBefore={Math.round(0.25 * fps)}
          playbackRate={1.12}
          zoomFrom={1.0}
          zoomTo={1.035}
        />
        <Caption label="Heat any of the 118. Watch it melt." top={96} />
      </Sequence>

      <Sequence
        name="Gold mercury"
        from={Math.round(38.1 * fps)}
        durationInFrames={Math.round(3.5 * fps)}
        premountFor={fps}
      >
        <Shot
          src="gold.mp4"
          trimBefore={Math.round(0.2 * fps)}
          zoomFrom={1.0}
          zoomTo={1.03}
        />
        <Caption
          label="Any two of the 118, side by side."
          bottom={118}
        />
      </Sequence>

      <Sequence
        name="Carbon forms"
        from={Math.round(41.1 * fps)}
        durationInFrames={Math.round(3.4 * fps)}
        premountFor={fps}
      >
        <Shot
          src="carbon.mp4"
          trimBefore={Math.round(0.2 * fps)}
          zoomFrom={1.0}
          zoomTo={1.04}
        />
        <Caption
          label="Any element, any form. Carbon is one of 118."
          bottom={118}
        />
      </Sequence>

      <Sequence
        name="Heft"
        from={Math.round(44.0 * fps)}
        durationInFrames={Math.round(3.2 * fps)}
        premountFor={fps}
      >
        <Shot
          src="heft.mp4"
          trimBefore={Math.round(0.15 * fps)}
          zoomFrom={1.0}
          zoomTo={1.03}
        />
        <Caption label="All 118, redrawn by heft." bottom={128} />
      </Sequence>

      <Sequence
        name="Temperature"
        from={Math.round(46.7 * fps)}
        durationInFrames={Math.round(3.3 * fps)}
        premountFor={fps}
      >
        <Shot
          src="sweep.mp4"
          trimBefore={Math.round(0.1 * fps)}
          playbackRate={1.2}
          zoomFrom={1.0}
          zoomTo={1.03}
        />
        <Caption
          label="Live temperature, for every one of the 118."
          bottom={248}
        />
      </Sequence>

      <Sequence
        name="Language"
        from={Math.round(49.5 * fps)}
        durationInFrames={Math.round(2.5 * fps)}
        premountFor={fps}
      >
        <Shot
          src="lang.mp4"
          trimBefore={Math.round(0.15 * fps)}
          zoomFrom={1.0}
          zoomTo={1.02}
          fadeOut={10}
        />
        <Caption
          label="All 118 elements, in English and Tiếng Việt."
          bottom={188}
        />
      </Sequence>

      <Sequence
        name="End card"
        from={Math.round(51.5 * fps)}
        durationInFrames={Math.round(3.5 * fps)}
        premountFor={fps}
      >
        <EndCard />
      </Sequence>
    </AbsoluteFill>
  );
};
