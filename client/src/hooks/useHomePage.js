// Custom hooks for the home page. A custom hook is a function that starts with
// "use" and calls other hooks, so the same behaviour can be reused.
import { useEffect, useRef, useState } from "react";

// Adds the class "is-in-view" the first time the element scrolls into view.
export function useScrollReveal() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("is-in-view");
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("is-in-view");
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return ref;
}

// Makes sure ".appear" elements end up visible even if their CSS animation never ran.
export function useAppearFallback() {
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll(".appear, .hero-photo"));

    const handlers = elements.map((el) => {
      const onEnd = () => el.classList.add("is-in");
      el.addEventListener("animationend", onEnd, { once: true });
      return [el, onEnd];
    });

    let raf1 = requestAnimationFrame(() => {
      let raf2 = requestAnimationFrame(() => {
        elements.forEach((el) => {
          const anims = typeof el.getAnimations === "function" ? el.getAnimations() : [];
          const active = anims.some((a) => a.playState === "running" || a.playState === "finished");
          if (!active) el.classList.add("is-in");
        });
      });
      return () => cancelAnimationFrame(raf2);
    });

    return () => {
      cancelAnimationFrame(raf1);
      handlers.forEach(([el, onEnd]) => el.removeEventListener("animationend", onEnd));
    };
  }, []);
}

// Mobile menu: open/closed state, closed by Escape or by widening the window.
export function useMenu() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.classList.toggle("menu-open", open);
    return () => document.body.classList.remove("menu-open"); // cleanup: also runs when leaving the page
  }, [open]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape" && open) setOpen(false);
    }
    function onResize() {
      if (window.matchMedia("(min-width: 901px)").matches && open) setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  return [open, setOpen];
}

// True once the page is scrolled down, so the header can shrink.
export function useHeaderScrolled(enterAt = 64, exitAt = 24) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let ticking = false;
    function apply() {
      ticking = false;
      setScrolled((prev) => {
        const y = window.scrollY;
        if (!prev && y > enterAt) return true;
        if (prev && y < exitAt) return false;
        return prev;
      });
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(apply);
    }
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [enterAt, exitAt]);

  return scrolled;
}
