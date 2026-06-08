import "./index.css";
import { Composition } from "remotion";
import { RegattaPromo } from "./Composition";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MyComp"
        component={RegattaPromo}
        durationInFrames={990}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{}}
      />
    </>
  );
};
