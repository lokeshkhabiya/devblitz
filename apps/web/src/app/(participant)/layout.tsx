import Header from "@/components/header";

export default function ParticipantLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <Header variant="participant" />
      {children}
    </>
  );
}
