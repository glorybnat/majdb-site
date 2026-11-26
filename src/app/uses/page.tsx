import { siteConfig } from "@/config/site";
import { Container } from "@/components/container";
import { Stagger, Item } from "@/components/anim";
import { SectionHeading } from "@/components/cards";
import { HandNote } from "@/components/sketch";
import { StackTile } from "@/components/stack";
import { stack, stackCount } from "@/config/stack";
import { CrumbBack } from "@/components/crumb-back";

export const metadata = {
  title: "Tech I use",
  description: "The tools I build with, break things with, and live in every day.",
};

export default function UsesPage() {
  return (
    <Container>
      <div className="pt-8 pb-24">
        <Stagger>
          <Item>
            <CrumbBack href="/" label={siteConfig.author} crumb="home" />
          </Item>
          <Item fromY={20}>
            <h1 className="text-3xl font-semibold tracking-tighter mt-8 mb-1">
              <span className="relative inline-block">
                Tech I use
              </span>
            </h1>
            <p className="meta mt-4 mb-14 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              {stackCount} tools in {stack.length} groups
              <HandNote rotate={-3} className="text-[1.15rem]">the stuff I keep coming back to</HandNote>
            </p>
          </Item>

          <div className="space-y-16">
            {stack.map((group) => (
              <Item key={group.id} fromY={16}>
                <section id={group.id}>
                  <SectionHeading title={group.title} note={group.aside} className="mb-7" />
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {group.items.map((item, i) => (
                      <StackTile key={item.name} item={item} index={i} />
                    ))}
                  </ul>
                </section>
              </Item>
            ))}
          </div>
        </Stagger>
      </div>
    </Container>
  );
}
