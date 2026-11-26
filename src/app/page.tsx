import { siteConfig } from "@/config/site";
import { Container } from "@/components/container";
import { getList, getCertList } from "@/lib/mdx";
import { HomeClient } from "@/components/home-client";
import { getEventTypes } from "@/lib/cal";
import { getLastSevenDays } from "@/lib/github";

// Meeting types come from Cal.com; refresh them hourly
export const revalidate = 3600;

export default async function Home() {
  // The home page only shows titles and metadata: drop the MDX bodies so
  // they aren't serialized into the page for the client component
  const projects = getList("projects").slice(0, 3).map((e) => ({ ...e, content: "" }));
  const articles = getList("articles").slice(0, 3).map((e) => ({ ...e, content: "" }));
  const certs = getCertList().slice(0, 3);
  const [events, week] = await Promise.all([getEventTypes(), getLastSevenDays()]);
  return (
    <Container wide>
      <HomeClient projects={projects} articles={articles} certs={certs} events={events} week={week} site={siteConfig} />
    </Container>
  );
}
