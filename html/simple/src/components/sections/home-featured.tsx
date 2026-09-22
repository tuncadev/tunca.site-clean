"use client";

import { useEffect, useState } from "react";
import type { ProjectPreview } from "@/features/projects/presentation";
import { pickRandom } from "@/lib/random";
import { HomeHero } from "./home-hero";
import { HomeClients } from "./home-clients";
import type { HomeSelection } from "./home-project-selector";

const HERO_TONES = ["ink", "cobalt", "paper", "orange", "violet"];
const CLIENT_TONES = ["cobalt", "ink", "violet", "orange", "cobalt"];

function selection(projects: ProjectPreview[], tones: string[]): HomeSelection[] {
  return projects.slice(0, 5).map((project, index) => ({
    label: project.title, tone: tones[index % tones.length], project,
  }));
}

export function HomeFeatured({ hero, clients, count }: {
  hero: ProjectPreview[]; clients: ProjectPreview[]; count: number;
}) {
  // Matching initial output keeps static HTML and hydration consistent.
  const [pools, setPools] = useState({ hero, clients });
  useEffect(() => {
    setPools({ hero: pickRandom(hero, 5), clients: pickRandom(clients, 5) });
  }, [hero, clients]);

  return <>
    <HomeHero items={selection(pools.hero, HERO_TONES)} count={count} />
    {pools.clients.length > 0 && <HomeClients items={selection(pools.clients, CLIENT_TONES)} />}
  </>;
}
