import { siteConfig } from "@/config/site";
import { Container } from "@/components/container";
import { Stagger, Item } from "@/components/anim";
import { CrumbBack } from "@/components/crumb-back";
import { BookingCard } from "@/components/booking-card";
import { HandNote } from "@/components/sketch";
import { getEventTypes } from "@/lib/cal";

export const revalidate = 3600;

export const metadata = {
  title: "Book a call",
  description: "Pick a time to talk about a project or an idea.",
};

export default async function BookPage() {
  const events = await getEventTypes();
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
                Book a call
              </span>
            </h1>
            <p className="meta mt-4 mb-12 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              A project, an idea, or just hello
              <HandNote rotate={-3} className="text-[1.15rem]">pick any open time</HandNote>
            </p>
          </Item>
          <Item>
            <BookingCard events={events} />
          </Item>
        </Stagger>
      </div>
    </Container>
  );
}
