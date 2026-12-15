import React from "react";
import { Composition, Folder } from "remotion";
import { Reel } from "./Reel";
import { FPS, HEIGHT, TOTAL_FRAMES, WIDTH } from "./shared/layout";
import type { ReelProps } from "./shared/types";
import { previewProps } from "./previewProps";
import { ChildrensDay, totalSec as cdTotal } from "./childrens-day/ChildrensDay";
import { FPS as CD_FPS } from "./childrens-day/script";
import { GuessTheDream } from "./childrens-day/guess/GuessTheDream";
import { TOTAL as GUESS_TOTAL } from "./childrens-day/guess/script";
import { CareerWeek } from "./childrens-day/week/CareerWeek";
import { TOTAL as WEEK_TOTAL } from "./childrens-day/week/script";
import { ChalkDreams } from "./childrens-day/chalk/ChalkDreams";
import { TOTAL as CHALK_TOTAL } from "./childrens-day/chalk/script";
import { NehruTribute } from "./childrens-day/tribute/NehruTribute";
import { TOTAL as TRIBUTE_TOTAL } from "./childrens-day/tribute/script";
import { POV_TOTAL, PovTeacher } from "./childrens-day/pov/PovTeacher";
import { DreamsStartSmall, totalFrames } from "./childrens-day/premium/DreamsStartSmall";
import { BUMPER_TOTAL, Bumper6, CAROUSEL_SLIDES, Carousel, STORY_TOTAL, Story9 } from "./childrens-day/cutdowns/Cutdowns";

import { ChristmasAd, GiftHero } from "./christmas/ChristmasAd";
import { FPS as XM_FPS, STYLES as XM_STYLES, T as XM_T } from "./christmas/script";

const cd = (sec: number) => Math.round(sec * CD_FPS);

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Reel"
        component={Reel}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={WIDTH}
        height={HEIGHT}
        defaultProps={previewProps satisfies ReelProps}
      />
      <Folder name="ChildrensDay">
        <Composition id="ChildrensDay" component={ChildrensDay} durationInFrames={cd(cdTotal("en"))} fps={CD_FPS} width={WIDTH} height={HEIGHT} defaultProps={{ lang: "en" as const }} />
        <Composition id="ChildrensDay-Hindi" component={ChildrensDay} durationInFrames={cd(cdTotal("hi"))} fps={CD_FPS} width={WIDTH} height={HEIGHT} defaultProps={{ lang: "hi" as const }} />
        {XM_STYLES.flatMap((style) =>
          (["en", "hi"] as const).map((lang) => (
            <Composition key={`${style}-${lang}`} id={`XM-${style}-${lang}`} component={ChristmasAd} durationInFrames={Math.round(XM_T.total * XM_FPS)} fps={XM_FPS} width={WIDTH} height={HEIGHT} defaultProps={{ style, lang }} />
          )),
        )}
        <Composition id="XM-gift-still" component={GiftHero} durationInFrames={150} fps={XM_FPS} width={WIDTH} height={HEIGHT} />
        <Composition id="CD-GuessTheDream" component={GuessTheDream} durationInFrames={cd(GUESS_TOTAL)} fps={CD_FPS} width={WIDTH} height={HEIGHT} />
        <Composition id="CD-CareerWeek" component={CareerWeek} durationInFrames={cd(WEEK_TOTAL)} fps={CD_FPS} width={WIDTH} height={HEIGHT} />
        <Composition id="CD-ChalkDreams" component={ChalkDreams} durationInFrames={cd(CHALK_TOTAL)} fps={CD_FPS} width={WIDTH} height={HEIGHT} />
        <Composition id="CD-NehruTribute" component={NehruTribute} durationInFrames={cd(TRIBUTE_TOTAL)} fps={CD_FPS} width={WIDTH} height={HEIGHT} />
        <Composition id="CD-PovTeacher" component={PovTeacher} durationInFrames={cd(POV_TOTAL)} fps={CD_FPS} width={WIDTH} height={HEIGHT} />
        <Composition id="CD-Story9" component={Story9} durationInFrames={cd(STORY_TOTAL)} fps={CD_FPS} width={WIDTH} height={HEIGHT} />
        <Composition id="CD-Bumper6" component={Bumper6} durationInFrames={cd(BUMPER_TOTAL)} fps={CD_FPS} width={WIDTH} height={HEIGHT} />
        <Composition id="CD-DreamsStartSmall-Hero" component={DreamsStartSmall} durationInFrames={totalFrames("long")} fps={CD_FPS} width={WIDTH} height={HEIGHT} defaultProps={{ cut: "long" as const }} />
        <Composition id="CD-DreamsStartSmall-Short" component={DreamsStartSmall} durationInFrames={totalFrames("short")} fps={CD_FPS} width={WIDTH} height={HEIGHT} defaultProps={{ cut: "short" as const }} />
        <Composition id="CD-Carousel" component={Carousel} durationInFrames={CAROUSEL_SLIDES} fps={CD_FPS} width={WIDTH} height={1350} />
      </Folder>
    </>
  );
};
