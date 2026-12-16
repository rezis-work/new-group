import { HeroSection } from "@/components/home/HeroSection";
import { SignatureResidencesSection } from "@/components/home/SignatureResidencesSection";
import { StatsAndFrameSection } from "@/components/home/StatsAndFrameSection";
import { ProjectsShowcaseSection } from "@/components/home/ProjectsShowcaseSection";
import { TbilisiAtlasSection } from "@/components/home/TbilisiAtlasSection";
import { ScrollTelemetryRail } from "@/components/ui/ParallaxUI";

const MARQUEE_ITEMS = [
  "NEW GROUP UNIVERSITY • 20F",
  "PALIASHVILI VAKE • 9F",
  "NUTSUBIDZE IV • WAFFLE GRID",
  "VAZISUBANI • TIMBER LOUVERS",
  "QAVTARADZE 58 • SABURTALO",
  "DIGHOMI 2027 • TRAVERTINE",
  "LIVE 3D SINGLE APARTMENTS",
  "0% DEVELOPER INSTALLMENT",
];

export default function HomePage() {
  return (
    <>
      <ScrollTelemetryRail />
      <HeroSection />

      {/* Luxury Kinetic Architectural Ticker Ribbon */}
      <div className="relative border-y border-white/10 bg-[#0A101A] py-3.5 overflow-hidden select-none">
        <div className="flex whitespace-nowrap gap-10 animate-arch-marquee">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span
              key={idx}
              className="inline-flex items-center gap-4 text-[11px] font-mono-tech tracking-[0.26em] uppercase text-slate-300"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#D9B682]" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* Live Interactive 3D Single Apartments & Floor Plate Studio RIGHT on the Homepage */}
      <SignatureResidencesSection />

      {/* Portfolio Showcase (All 16 Projects) */}
      <ProjectsShowcaseSection />

      {/* Who We Are + Interactive White Frame vs Green Frame Comparator */}
      <StatsAndFrameSection />

      {/* 3D Topographic Tbilisi Atlas with Bezier Flight Arcs */}
      <TbilisiAtlasSection />
    </>
  );
}
