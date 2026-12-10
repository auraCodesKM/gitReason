// The row of four feature names under the hero.
import { useScrollReveal } from "../../hooks/useHomePage";

const FEATURES = [
  { glyph: "<", value: "Architecture Graph", label: "Maps structure" },
  { glyph: "%", value: "Code RAG", label: "Grounded retrieval" },
  { glyph: "*", value: "Git Risk Analysis", label: "Change risk" },
  { glyph: "#", value: "Impact Analysis", label: "Blast radius" },
];

export function FeatureStrip() {
  const ref = useScrollReveal();

  // .map() turns each array item into JSX. `key` lets React's virtual DOM tell the items apart.
  return (
      <section className="feature-strip" ref={ref}>
        <div className="feature-strip-inner">
          {FEATURES.map(({ glyph, value, label }) => (
            <div className="feature-stat" key={value}>
              <span className="feature-stat-icon">{glyph}</span>
              <span className="feature-stat-value">{value}</span>
              <span className="feature-stat-label">{label}</span>
            </div>
          ))}
        </div>
      </section>
  );
}
