import Header from "@/components/header";

export default function OrganizerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header variant="organizer" />
      {children}
    </>
  );
}
