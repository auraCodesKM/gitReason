// "/": the landing page. It only arranges components; each section is its own file
// in components/home/ (reusable components).
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import "drawably/style.css";
import "../components/home/sections-base.css";
import Problem from "../components/home/Problem";
import Understand from "../components/home/Understand";
import HowItWorks from "../components/home/HowItWorks";
import ArchitectureViz from "../components/home/ArchitectureViz";
import RiskImpact from "../components/home/RiskImpact";
import AskCodebase from "../components/home/AskCodebase";
import TechFoundation from "../components/home/TechFoundation";
import FinalCTA from "../components/home/FinalCTA";
import Footer from "../components/home/Footer";
import { SectionDoodle } from "../components/home/SectionDoodle";
import { HomeHeader } from "../components/home/HomeHeader";
import { Hero, HeroVideo } from "../components/home/Hero";
import { FeatureStrip } from "../components/home/FeatureStrip";
import { useAppearFallback } from "../hooks/useHomePage";

export default function HomePage() {
  useAppearFallback();
  const [searchParams, setSearchParams] = useSearchParams();

  // After GitHub sign-in the URL is /?auth=success&repo=owner/name: remember the repo...
  const [initialRepo] = useState(() => (searchParams.get("auth") === "success" && searchParams.get("repo")) || "");
  // ...then tidy the URL.
  useEffect(() => {
    if (initialRepo) setSearchParams({}, { replace: true });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <div className="grain" />
      <HeroVideo />
      <HomeHeader />
      <Hero initialRepo={initialRepo} />

      <SectionDoodle />
      <FeatureStrip />
      <SectionDoodle />
      <Problem />
      <SectionDoodle />
      <Understand />
      <SectionDoodle />
      <HowItWorks />
      <SectionDoodle />
      <ArchitectureViz />
      <SectionDoodle />
      <RiskImpact />
      <SectionDoodle />
      <AskCodebase />
      <SectionDoodle />
      <TechFoundation />
      <SectionDoodle />
      <FinalCTA />
      <Footer />
    </>
  );
}
