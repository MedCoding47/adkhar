import React from "react";
import { Composition, Still } from "remotion";
import { Avatar, AvatarProps } from "./avatar/Avatar";
import { Dua, DuaProps } from "./dua/Dua";
import { Salawat, SalawatProps, salawatLen } from "./dua/Salawat";
import { Cover, CoverProps } from "./dua/Cover";
import { QuranClip, QuranClipProps } from "./quran/QuranClip";
import duaSample from "../public/voice/v02_dua/props.json";
import { HelloWorld } from "./HelloWorld";
import { Reel, ReelData } from "./reel/Reel";
import podcast01 from "../public/podcast01/reel.json";
import { Daily, DailyProps, timing } from "./daily/Daily";
import { Story, StoryProps } from "./story/Story";
import storySample from "../public/stories/s01_salawat/props.json";

const FPS = 30;

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="HelloWorld" component={HelloWorld} durationInFrames={90} fps={30} width={1280} height={720} />
    <Composition
      id="Podcast01"
      component={Reel}
      durationInFrames={Math.ceil((podcast01 as ReelData).durationSec * FPS)}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={{ data: podcast01 as ReelData }}
    />
    <Composition
      id="Daily"
      component={Daily}
      durationInFrames={300}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={{ format: "virtue", text: "كَلِمَتَانِ خَفِيفَتَانِ عَلَى اللِّسَانِ، ثَقِيلَتَانِ فِي الْمِيزَانِ، حَبِيبَتَانِ إِلَى الرَّحْمَنِ: سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ", source: "متفق عليه", handle: "@light.in.dunya" } as DailyProps}
      calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(timing(props as DailyProps).total * FPS) })}
    />
    <Composition
      id="Story"
      component={Story}
      durationInFrames={900}
      fps={FPS}
      width={1080}
      height={1920}
      defaultProps={storySample as unknown as StoryProps}
      calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil((props as StoryProps).durationSec * FPS) })}
    />
    <Composition id="Dua" component={Dua} durationInFrames={900} fps={FPS} width={1080} height={1920} defaultProps={duaSample as unknown as DuaProps}
      calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil((props as DuaProps).durationSec * FPS) })} />
    <Composition id="QuranClip" component={QuranClip} durationInFrames={900} fps={FPS} width={1080} height={1920}
      defaultProps={{ video: "", rate: 1, audio: "", durationSec: 30, surah: "", reciter: "", handle: "", lines: [] } as QuranClipProps}
      calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil((props as QuranClipProps).durationSec * FPS) })} />
    <Composition id="Salawat" component={Salawat} durationInFrames={900} fps={FPS} width={1080} height={1920}
      defaultProps={{ audio: "salawat/v06_salawat/audio.wav", count: 100, per: 1.2, intro: 4.5, hold: 3, outro: 4.5, handle: "@light.in.dunya" } as SalawatProps}
      calculateMetadata={({ props }) => ({ durationInFrames: Math.ceil(salawatLen(props as SalawatProps) * FPS) })} />
    <Still id="Cover" component={Cover} width={1080} height={1920}
      defaultProps={{ scene: "night_sky", pose: "dua", pill: "ذكر قبل النوم", title: ["قلها قبل", "أن تنام"], hl: ["تنام"], sub: "غُفرت ذنوبه ولو كانت مثل زَبَد البحر", handle: "@light.in.dunya" } as CoverProps} />
    <Still id="Avatar" component={Avatar} width={1080} height={1080} defaultProps={{ variant: "path" } as AvatarProps} />
  </>
);
