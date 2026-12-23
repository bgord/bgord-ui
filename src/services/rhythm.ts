type RhythmBaseType = number;
type RhythmTimesType = number;

const DEFAULT_BASE_PX = 12;

export function Rhythm(base: RhythmBaseType = DEFAULT_BASE_PX) {
  return {
    times(times: RhythmTimesType) {
      const raw = base * times;
      const px = `${raw}px`;

      const dimensions = {
        height: { height: px },
        minHeight: { minHeight: px },
        maxHeight: { maxHeight: px },
        width: { width: px },
        minWidth: { minWidth: px },
        maxWidth: { maxWidth: px },
        square: { height: px, width: px },
      };

      const style = {
        height: { style: dimensions.height },
        minHeight: { style: dimensions.minHeight },
        maxHeight: { style: dimensions.maxHeight },
        width: { style: dimensions.width },
        minWidth: { style: dimensions.minWidth },
        maxWidth: { style: dimensions.maxWidth },
        square: { style: dimensions.square },
      };

      return { px, raw, style, ...dimensions };
    },
  };
}
