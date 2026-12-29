export default function GlassCard({
  children,
  className = '',
  gold = false,
  as: Component = 'div',
  ...rest
}) {
  return (
    <Component
      className={`${
        gold ? 'glass-panel-gold' : 'glass-panel'
      } rounded-2xl transition-[border-color,background-color] duration-200 ${className}`}
      {...rest}
    >
      {children}
    </Component>
  );
}
