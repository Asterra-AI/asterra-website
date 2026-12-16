import type { Metadata } from "next";
import {
  Accuracy,
  BlindSpot,
  Dashboard,
  Faq,
  FinalCta,
  GettingStarted,
  Ground,
  HearIt,
  Hero,
  OneSystem,
  Proof,
  YourWay,
} from "@/components/home";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `Voice AI for Restaurants · ${site.name}` },
  description: site.description,
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <Hero />
      <BlindSpot />
      <HearIt />
      <OneSystem />
      <YourWay />
      <Dashboard />
      <Proof />
      <Accuracy />
      {/* One ground under all three: the contour lines run down the two white sections and on into the dark one. */}
      <Ground dark="build-my-demo" plain="faq">
        <GettingStarted />
        <Faq />
        <FinalCta />
      </Ground>
    </>
  );
}
