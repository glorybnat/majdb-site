import { siteConfig } from "@/config/site";
import { Container } from "@/components/container";
import { getList } from "@/lib/mdx";
import { Stagger, Item } from "@/components/anim";
import { ProjectCard } from "@/components/cards";
import { HandNote } from "@/components/sketch";
import { CrumbBack } from "@/components/crumb-back";
import { crumbName } from "@/lib/crumb";

export const metadata = {
  title: "All Projects",
  description: "Things I've built",
};

export default function ProjectsPage() {
  const list = getList("projects");
  return (
    <Container>
      <div className="pt-8 pb-24">
        <Stagger>
          <Item>
            <CrumbBack href="/" label={siteConfig.author} crumb="home" />
          </Item>
          <Item fromY={20}>
            <h1 className="text-3xl font-semibold tracking-tighter mt-8 mb-1">
              <span className="inline-block" style={crumbName("projects")} data-ascii="skip">
                Projects
              </span>
            </h1>
            <p className="meta mb-12 flex items-baseline gap-3">
              {list.length} {list.length === 1 ? "project" : "projects"}
              <HandNote rotate={-3} className="text-[1.15rem]">built, shipped, still running</HandNote>
            </p>
          </Item>
          {list.length === 0 ? (
            <Item>
              <div className="rounded-[var(--radius)] p-6" style={{ border: "1px solid var(--border)", color: "var(--fg-muted)" }}>
                <p>No projects published yet</p>
              </div>
            </Item>
          ) : (
            <ul className="spotlight-list space-y-5">
              {list.map((item) => (
                <Item key={item.slug} fromY={16}>
                  <li>
                    <ProjectCard entry={item} headingLevel={2} />
                  </li>
                </Item>
              ))}
            </ul>
          )}
        </Stagger>
      </div>
    </Container>
  );
}
