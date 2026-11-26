import { siteConfig } from "@/config/site";
import { Container } from "@/components/container";
import { getCertList } from "@/lib/mdx";
import { CertificationsGrid } from "@/components/certifications-grid";
import { Stagger, Item } from "@/components/anim";
import { CrumbBack } from "@/components/crumb-back";

export const metadata = { title: "Certifications" };

export default function CertificationsPage() {
  const certs = getCertList();
  return (
    <Container>
      <div className="pt-8 pb-24">
        <Stagger>
          <Item>
            <CrumbBack href="/" label={siteConfig.author} crumb="home" />
          </Item>
          <Item fromY={20}>
            <h1 className="text-3xl font-semibold tracking-tighter mt-8 mb-1">Certifications</h1>
            <p className="meta mb-12">
              {certs.length} {certs.length === 1 ? "certificate" : "certificates"}
            </p>
          </Item>
          <Item fromY={16}>
            <CertificationsGrid certs={certs} />
          </Item>
        </Stagger>
      </div>
    </Container>
  );
}
