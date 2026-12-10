// Home page section: the last "Analyze a Repository" call to action.
import { useState } from "react";
import { DrawablyButton } from "drawably/react";
import { useReveal, useParallax, useCursorParallax } from "../../hooks/useReveal";
import { RepoInputForm } from "../common/RepoInputForm";
import "./section-cta.css";

const SCROLL_LIMIT = 26;

export default function FinalCTA() {
  const [showRepoInput, setShowRepoInput] = useState(false);

  const [revealRef, inView] = useReveal({ threshold: 0.15 });
  const [scrollRef, rawScrollOffset] = useParallax(0.08);
  const [cursorRef, cursor, onMouseMove, onMouseLeave] = useCursorParallax(26);
  const scrollOffset = Math.max(-SCROLL_LIMIT, Math.min(SCROLL_LIMIT, rawScrollOffset));

  function setVisualRef(node) {
    revealRef.current = node;
    scrollRef.current = node;
    cursorRef.current = node;
  }

  return (
    <section id="start" className="cta-section">
      <div
        ref={setVisualRef}
        className={`cta-visual reveal ${inView ? "is-in" : ""}`}
        onMouseMove={onMouseMove}
        onMouseLeave={onMouseLeave}
      >
        <img
          src="/footer-tree.png"
          alt=""
          aria-hidden="true"
          className="cta-visual-art"
          style={{ transform: `translate(${cursor.x}px, ${cursor.y + scrollOffset}px)` }}
        />
        <div className="cta-scrim" />

        <div className="cta-inner">
          <h2 className="cta-title">Know what you&rsquo;re changing.</h2>
          <p className="cta-lede">Point GitReason at a repository and see the graph, the history, and the risk before you touch a line.</p>

          <div className="cta-actions">
            {showRepoInput ? (
              <RepoInputForm onEmptyBlur={() => setShowRepoInput(false)} />
            ) : (
              <DrawablyButton className="drawn-btn cta-btn" onClick={() => setShowRepoInput(true)}>
                Analyze a Repository
              </DrawablyButton>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
