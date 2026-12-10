// Hand-drawn divider between home page sections.
import { DrawablyDivider } from "drawably/react";
import "./section-doodle.css";

export function SectionDoodle() {
  return (
    <div className="section-doodle" aria-hidden="true">
      <DrawablyDivider className="section-doodle-line" />
    </div>
  );
}
