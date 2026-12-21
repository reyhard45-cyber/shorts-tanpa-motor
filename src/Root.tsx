import React from 'react';
import {Composition} from 'remotion';
import {BRIDGE_FRAMES, BridgeShort} from './videos/bridge/Bridge';
import {CastSheet} from './videos/motor/CastSheet';
import {MOTOR_FRAMES, MotorShort} from './videos/motor/Motor';
import {JarakDesign, JarakFaces} from './videos/jarak/Sheets';
import {JarakKey} from './videos/jarak/Key';
import {KosBoard} from './videos/kos/Board';
import {KOS_EP1_FRAMES, KosEp1} from './videos/kos/Episode';
import {KOS_EP1V2_FRAMES, KosEp1V2} from './videos/kos/EpisodeV2';
import {KOS_EP1V3_FRAMES, KosEp1V3} from './videos/kos/EpisodeV3';
import {KOS_EP2_FRAMES, KosEp2} from './videos/kos/Episode2';
import {KOS_EP3_FRAMES, KosEp3} from './videos/kos/Episode3';
import {KOS_EP4_FRAMES, KosEp4} from './videos/kos/Episode4';
import {KOS_EP5_FRAMES, KosEp5} from './videos/kos/Episode5';
import {KOS_EP6_FRAMES, KosEp6} from './videos/kos/Episode6';
import {KOS_EP7_FRAMES, KosEp7} from './videos/kos/Episode7';
import {KOS_EP8_FRAMES, KosEp8} from './videos/kos/Episode8';
import {KOS_EP9_FRAMES, KosEp9} from './videos/kos/Episode9';
import {KOS_EP10_FRAMES, KosEp10} from './videos/kos/Episode10';
import {KOS_EP11_FRAMES, KosEp11} from './videos/kos/Episode11';
import {KOS_S2EP1_FRAMES, KosS2Ep1} from './videos/kos/S2Episode1';
import {KOS_S2EP2_FRAMES, KosS2Ep2} from './videos/kos/S2Episode2';
import {KOS_S2EP3_FRAMES, KosS2Ep3} from './videos/kos/S2Episode3';
import {STRUK_TES_FRAMES, StrukTesGaya} from './videos/struk/TesGaya';
import {STRUK_P1_FRAMES, StrukPart1} from './videos/struk/Part1';
import {WargaAvatar} from './videos/warga/Avatar';
import {DEMO_FRAMES, WargaDemo, WargaFaces, WargaLineup, WargaTurn} from './videos/warga/Sheets';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* Template contoh dari skill cartoon-3d-short (referensi gaya, tidak untuk dipublikasikan) */}
      <Composition id="MotorShort" component={MotorShort} durationInFrames={MOTOR_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="CastSheet" component={CastSheet} durationInFrames={1} fps={30} width={1900} height={1700} />
      {/* Warga Bantal: karakter 3D khas (preview) */}
      <Composition id="WargaLineup" component={WargaLineup} durationInFrames={90} fps={30} width={1920} height={1080} />
      <Composition id="WargaFaces" component={WargaFaces} durationInFrames={30} fps={30} width={1920} height={1080} defaultProps={{who: 0}} />
      <Composition id="WargaTurn" component={WargaTurn} durationInFrames={30} fps={30} width={1920} height={1080} defaultProps={{who: 0}} />
      <Composition id="WargaDemo" component={WargaDemo} durationInFrames={DEMO_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="WargaAvatar" component={WargaAvatar} durationInFrames={1} fps={30} width={1080} height={1080} defaultProps={{variant: "apri" as const}} />
      {/* Kos Bu Endang (Warga Bantal) ep.1: storyboard, frame N = shot N */}
      <Composition id="KosEp1" component={KosEp1} durationInFrames={KOS_EP1_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KosEp1V2" component={KosEp1V2} durationInFrames={KOS_EP1V2_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KosEp1V3" component={KosEp1V3} durationInFrames={KOS_EP1V3_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KosEp2" component={KosEp2} durationInFrames={KOS_EP2_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KosEp3" component={KosEp3} durationInFrames={KOS_EP3_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KosEp4" component={KosEp4} durationInFrames={KOS_EP4_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KosEp5" component={KosEp5} durationInFrames={KOS_EP5_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KosEp6" component={KosEp6} durationInFrames={KOS_EP6_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KosEp7" component={KosEp7} durationInFrames={KOS_EP7_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KosEp8" component={KosEp8} durationInFrames={KOS_EP8_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KosEp9" component={KosEp9} durationInFrames={KOS_EP9_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KosEp10" component={KosEp10} durationInFrames={KOS_EP10_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KosEp11" component={KosEp11} durationInFrames={KOS_EP11_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KosS2Ep1" component={KosS2Ep1} durationInFrames={KOS_S2EP1_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KosS2Ep2" component={KosS2Ep2} durationInFrames={KOS_S2EP2_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KosS2Ep3" component={KosS2Ep3} durationInFrames={KOS_S2EP3_FRAMES} fps={30} width={1080} height={1920} />
      {/* Struk dari Besok (21 Des 2026): tes gaya, lalu Part 1 */}
      <Composition id="StrukTesGaya" component={StrukTesGaya} durationInFrames={STRUK_TES_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="StrukPart1" component={StrukPart1} durationInFrames={STRUK_P1_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="KosBoard" component={KosBoard} durationInFrames={6} fps={30} width={1080} height={1920} />
      {/* Jarak Satu Meter: karakter anime 3D (desain) */}
      <Composition id="JarakDesign" component={JarakDesign} durationInFrames={30} fps={30} width={1920} height={1080} />
      <Composition id="JarakFaces" component={JarakFaces} durationInFrames={30} fps={30} width={1920} height={1080} defaultProps={{who: 0}} />
      <Composition id="JarakKey" component={JarakKey} durationInFrames={30} fps={30} width={1080} height={1920} />
      <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    </>
  );
};
