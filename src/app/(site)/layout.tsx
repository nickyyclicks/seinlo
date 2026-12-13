import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageCount } from "@/components/PageCount";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main className="sn-site4">{children}</main>
      <SiteFooter />
      <PageCount />
    </>
  );
}
