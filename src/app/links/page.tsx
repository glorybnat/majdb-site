import { Container } from "@/components/container";
import { Stagger, Item } from "@/components/anim";
import { siteConfig } from "@/config/site";
import { LinksClient } from "@/components/links-client";
import { CrumbBack } from "@/components/crumb-back";

export const metadata = {
  title: "Links",
  description: "All my links in one place",
};

export default function LinksPage() {
  return (
    <Container>
      <div className="pt-8 pb-24">
        <Stagger>
          <Item>
            <CrumbBack href="/" label={siteConfig.author} crumb="home" />
          </Item>
          <Item fromY={20}>
            <h1 className="mt-8 mb-2">Links</h1>
            <p className="mb-12 text-base" style={{ color: "var(--fg-muted)" }}>
              Where to find me, and the quickest ways to reach me
            </p>
          </Item>
          <LinksClient links={siteConfig.links} />
        </Stagger>
      </div>
    </Container>
  );
}
