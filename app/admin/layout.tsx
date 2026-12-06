import SiteHeader from "@/components/siteHeader";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader links={[{ href: "/admin", label: "Pending requests" }]} />
      {children}
    </>
  );
}
