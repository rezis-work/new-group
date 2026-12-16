import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PROJECTS, getProjectBySlug } from "@/data/projects";
import { ProjectDetailClient } from "@/components/projects/ProjectDetailClient";

export function generateStaticParams() {
  return PROJECTS.map((p) => ({ slug: p.slug }));
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#070B11] flex items-center justify-center text-xs font-mono-tech text-slate-400">
          Loading 3D Architectural Explorer...
        </div>
      }
    >
      <ProjectDetailClient project={project} />
    </Suspense>
  );
}
