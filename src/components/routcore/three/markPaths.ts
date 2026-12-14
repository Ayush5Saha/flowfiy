/**
 * The Routcore "R" mark as SVG paths, in the pixel space of the logo image
 * Ayush shared on 2026-12-11 (traced by eye). Swap these strings for the
 * official vector when it arrives; the logo, the 3D mark and the route all
 * read from this file.
 */
export const MARK_VIEWBOX = "355 300 560 495";
export const MARK_CENTRE = { x: 634, y: 547.5 };
export const MARK_HEIGHT_PX = 475;

/** The navy letterform. */
export const MARK_NAVY_PATHS = [
  "M413 310 H715 Q857 310 857 455 Q857 560 772 605 L903 775 H795 L665 605 L730 540 Q772 500 770 455 Q766 400 712 398 H497 Z",
  "M425 398 L510 487 V610 L425 688 Z",
] as const;

/** The two blue route strokes. */
export const MARK_BLUE_PATHS = [
  "M545 457 H712 Q738 457 738 483 Q738 498 726 511 L448 785 H365 L638 528 Q650 517 668 517 Q686 516 686 503 Q686 494 672 494 H583 Z",
  "M630 648 Q655 662 655 690 Q655 712 638 727 L598 773 Q588 785 568 785 H490 Z",
] as const;

/** The long blue stroke's axis, bottom-left to top-right. The 3D route runs along it. */
export const LONG_STROKE = { from: { x: 365, y: 785 }, to: { x: 726, y: 511 } } as const;
