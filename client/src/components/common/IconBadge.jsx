// Small colored square with an icon. The icon itself is passed in as a prop (a component can be a prop).
import "./icon-badge.css";

export function IconBadge({ icon: Icon, tone = "accent" }) {
  return (
    <span className={`icon-badge icon-badge-${tone}`}>
      <Icon size={14} strokeWidth={2} />
    </span>
  );
}
