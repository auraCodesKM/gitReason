// Top of the home page: background video, headline and the "Analyze a Repository" button.
import { useEffect, useRef, useState } from "react";
import { DrawablyButton } from "drawably/react";
import { RepoInputForm } from "../common/RepoInputForm";
import { DrawnUnderline } from "../common/DrawnUnderline";
import { SparkleIcon, WorkflowStatIcon, DownloadStatIcon, AvatarsStatIcon } from "./HomeIcons";

export function HeroVideo() {
  const videoRef = useRef(null); // a ref gives direct access to the real DOM element

  // Fade the video in once its first frame is ready.
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    const onLoadedData = () => el.classList.add("is-in");
    el.addEventListener("loadeddata", onLoadedData, { once: true });
    return () => el.removeEventListener("loadeddata", onLoadedData); // cleanup
  }, []);

  return (
      <video
        ref={videoRef}
        className="hero-photo"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
      >
        <source src="/hero.mp4" type="video/mp4" />
      </video>
  );
}

// Props: initialRepo = a repository to check straight away ("" for none).
export function Hero({ initialRepo }) {
  const [showRepoInput, setShowRepoInput] = useState(Boolean(initialRepo));

  return (
      <div className="page">
        <div className="menu-backdrop" />

        <main className="hero" id="top">
          <div className="hero-copy">
            <span className="badge appear appear--pop" style={{ "--d": "0.22s" }}>
              <SparkleIcon />
              CODEBASE INTELLIGENCE
            </span>

            <h1>
              <span className="headline-line">
                <span className="appear appear--mask" style={{ "--d": "0.42s" }}>
                  Understand Your <span className="headline-accent"><em>Codebase</em><DrawnUnderline /></span>.
                </span>
              </span>
              <span className="headline-line">
                <span className="appear appear--mask" style={{ "--d": "0.62s" }}>
                  Before You Change It.
                </span>
              </span>
            </h1>

            <p className="lede appear appear--soft" style={{ "--d": "0.82s" }}>
              Map architecture. Trace risk. See what breaks &mdash; before you touch a line.
            </p>

            <div className="hero-actions">
              {showRepoInput ? (
                <RepoInputForm initialRepo={initialRepo} onEmptyBlur={() => setShowRepoInput(false)} />
              ) : (
                <DrawablyButton
                  className="drawn-btn appear appear--btn"
                  style={{ "--d": "0.96s" }}
                  onClick={() => setShowRepoInput(true)}
                >
                  Analyze a Repository
                </DrawablyButton>
              )}
              <a href="#demo" className="btn btn-ghost appear appear--side" style={{ "--d": "1.10s" }}>
                See How It Works
              </a>
            </div>
          </div>
        </main>

        <footer className="stats">
          <span className="stat appear appear--stat" style={{ "--d": "1.12s" }}>
            <WorkflowStatIcon />
            Architecture Graph
          </span>
          <span className="stat appear appear--stat" style={{ "--d": "1.28s" }}>
            <DownloadStatIcon />
            Git Risk Analysis
          </span>
          <span className="stat appear appear--stat" style={{ "--d": "1.44s" }}>
            <AvatarsStatIcon />
            Impact Analysis
          </span>
        </footer>
      </div>
  );
}
