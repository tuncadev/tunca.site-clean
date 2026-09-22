const DEFAULT_MINIMIZE_DURATION = 760 / 3;

function parseCssDuration(value: string) {
  const normalizedValue = value.trim();
  const duration = Number.parseFloat(normalizedValue);

  if (!Number.isFinite(duration)) {
    return DEFAULT_MINIMIZE_DURATION;
  }

  return normalizedValue.endsWith("ms") ? duration : duration * 1000;
}

function mix(start: number, end: number, progress: number) {
  return start + (end - start) * progress;
}

function createWindowTransform(
  translateX: number,
  translateY: number,
  scaleX: number,
  scaleY: number,
  skewX = 0,
  rotation = 0,
) {
  return `translate3d(${translateX}px, ${translateY}px, 0) rotate(${rotation}deg) skewX(${skewX}deg) scaleX(${scaleX}) scaleY(${scaleY})`;
}

function createMinimizeKeyframes(source: HTMLElement, target: HTMLElement): Keyframe[] {
  const sourceBounds = source.getBoundingClientRect();
  const targetBounds = target.getBoundingClientRect();
  const translateX =
    targetBounds.left + targetBounds.width / 2 - (sourceBounds.left + sourceBounds.width / 2);
  const translateY =
    targetBounds.top + targetBounds.height / 2 - (sourceBounds.top + sourceBounds.height / 2);
  const finalScaleX = Math.max(0.025, targetBounds.width / sourceBounds.width);
  const finalScaleY = Math.max(0.012, targetBounds.height / sourceBounds.height);

  return [
    {
      offset: 0,
      opacity: 1,
      transform: createWindowTransform(0, 0, 1, 1),
      easing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
    },
    {
      offset: 0.2,
      opacity: 1,
      transform: createWindowTransform(
        translateX * 0.05,
        translateY * 0.05,
        0.98,
        0.95,
        -1.5,
        0.35,
      ),
      easing: "cubic-bezier(0.32, 0, 0.67, 0)",
    },
    {
      offset: 0.48,
      opacity: 0.98,
      transform: createWindowTransform(
        translateX * 0.32,
        translateY * 0.32,
        mix(1, finalScaleX, 0.2),
        mix(1, finalScaleY, 0.38),
        4.5,
        -0.9,
      ),
      easing: "cubic-bezier(0.65, 0, 0.35, 1)",
    },
    {
      offset: 0.76,
      opacity: 0.9,
      transform: createWindowTransform(
        translateX * 0.72,
        translateY * 0.72,
        mix(1, finalScaleX, 0.68),
        mix(1, finalScaleY, 0.76),
        -8,
        1.7,
      ),
      easing: "cubic-bezier(0.32, 0.72, 0, 1)",
    },
    {
      offset: 0.92,
      opacity: 0.55,
      transform: createWindowTransform(
        translateX * 0.94,
        translateY * 0.94,
        Math.max(finalScaleX * 2.2, 0.08),
        Math.max(finalScaleY * 2.8, 0.055),
        6,
        -2.25,
      ),
      easing: "cubic-bezier(0.2, 0.8, 0.2, 1)",
    },
    {
      offset: 1,
      opacity: 0,
      transform: createWindowTransform(translateX, translateY, finalScaleX, finalScaleY, 0, 0),
    },
  ];
}

function createWindowsMinimizeKeyframes(source: HTMLElement, target: HTMLElement): Keyframe[] {
  const sourceBounds = source.getBoundingClientRect();
  const targetBounds = target.getBoundingClientRect();
  const translateX =
    targetBounds.left + targetBounds.width / 2 - (sourceBounds.left + sourceBounds.width / 2);
  const translateY =
    targetBounds.top + targetBounds.height / 2 - (sourceBounds.top + sourceBounds.height / 2);
  const finalScale = Math.max(
    0.035,
    Math.min(targetBounds.width / sourceBounds.width, targetBounds.height / sourceBounds.height),
  );

  return [
    { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
    {
      offset: 0.46,
      opacity: 0.96,
      transform: `translate3d(${translateX * 0.25}px, ${translateY * 0.25}px, 0) scale(0.92)`,
    },
    {
      opacity: 0,
      transform: `translate3d(${translateX}px, ${translateY}px, 0) scale(${finalScale})`,
    },
  ];
}

export function createWindowMinimizeAnimation(
  source: HTMLElement,
  target: HTMLElement,
  id: string,
) {
  const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? 1
    : parseCssDuration(getComputedStyle(source).getPropertyValue("--motion-window-minimize"));

  const keyframes =
    document.documentElement.dataset.systemTheme === "windows"
      ? createWindowsMinimizeKeyframes(source, target)
      : createMinimizeKeyframes(source, target);

  return source.animate(keyframes, {
    duration,
    fill: "both",
    id,
  });
}
