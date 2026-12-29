import { useAnimatedNumber } from '../../hooks/useAnimatedNumber';

export default function AnimatedNumber({
  value,
  duration = 700,
  decimals = 0,
  prefix = '',
  suffix = '',
  className = '',
}) {
  const animated = useAnimatedNumber(value, duration);
  const formatted =
    decimals > 0
      ? animated.toLocaleString(undefined, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : Math.round(animated).toLocaleString();

  return (
    <span className={`tabular-nums ${className}`}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
