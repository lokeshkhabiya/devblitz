import Header from "@/components/header";
import LandingSections from "@/components/landing-sections";

export default function Home() {
  return (
    <>
      <Header variant="public" />
      <main className="overflow-y-auto">
        <LandingSections />
      </main>
    </>
  );
}
