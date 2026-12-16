/**
 * Decorative strip for the header utility bar, built from real pixel-art sprites:
 * a German Shepherd chases a bouncing tennis ball, stops to bark at a cat,
 * then runs back. Sprite strips live in /public/sprites; animation is CSS
 * (.ilp-* / .spr-* rules in index.css) and pauses for reduced motion.
 *
 * Sprite credits (both CC0 / public domain, from OpenGameArt.org):
 *   German Shepherd: "German Shepherd" by Shepardskin
 *   Cat:             "Cat Sprites" by Shepardskin
 */
import { useLayoutEffect, useRef } from 'react';

/* Every page renders its own Header, so this lane remounts on navigation.
   To make the pets carry on where they were (instead of restarting), all
   lane animations are seeked to the time elapsed since one shared start
   moment, kept for the browser tab in sessionStorage. */
const START_KEY = 'ilp-play-lane-start';

const getLaneStart = () => {
  try {
    const saved = Number(sessionStorage.getItem(START_KEY));
    if (saved > 0) return saved;
    const now = Date.now();
    sessionStorage.setItem(START_KEY, String(now));
    return now;
  } catch {
    return Date.now(); // storage blocked: just play from the start
  }
};

const PetPlayLane = () => {
  const laneRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const lane = laneRef.current;
    if (!lane || typeof lane.getAnimations !== 'function') return;
    const elapsed = Date.now() - getLaneStart();
    // Same elapsed time for every animation: all loops share one start, so they stay in sync.
    lane.getAnimations({ subtree: true }).forEach((a) => {
      a.currentTime = elapsed;
    });
  }, []);

  return (
  <div ref={laneRef} aria-hidden className="relative mr-4 h-full min-w-0 flex-1 select-none overflow-hidden">
    <div className="ilp-runner absolute bottom-[1px]">
      {/* As drawn the dog faces left, so the ball goes first; the group is mirrored on the run to the right */}
      <div className="ilp-flip flex items-end gap-2">
        <span className="ilp-ball mb-[1px] block">
          <span className="spr spr-ball block" />
        </span>
        <span className="relative block h-[27px] w-[44px]">
          <span className="spr spr-dog-run ilp-show-run absolute bottom-0 left-0" />
          <span className="spr spr-dog-bark ilp-show-bark absolute bottom-0 left-0" />
        </span>
      </div>
    </div>
    {/* Cat: idles → sits watching → startled by the bark → flees off the left edge → strolls back in from the right */}
    <div className="ilp-cat-pos absolute bottom-[1px]">
      <div className="ilp-cat-face">
        <div className="ilp-cat-hop relative h-[24px] w-[33px]">
          <span className="spr spr-cat-idle absolute bottom-0 left-0" />
          <span className="spr spr-cat-sit absolute bottom-0 left-0" />
          <span className="spr spr-cat-run absolute bottom-0 left-0" />
          <span className="spr spr-cat-walk absolute bottom-0 left-0" />
        </div>
      </div>
    </div>
  </div>
  );
};

export default PetPlayLane;
