import { useLocation } from "wouter";
import ParticleBackground from "@/components/ParticleBackground";
import ManagerNamingModal from "@/components/ManagerNamingModal";

export default function ManagerNamingPage() {
  const [, setLocation] = useLocation();

  const handleComplete = (name: string) => {
    //TODO: remove mock functionality - save manager name to Firebase
    console.log("Manager named:", name);
    localStorage.setItem("nexar-manager-name", name);
    setLocation("/chat");
  };

  return (
    <div className="min-h-screen relative">
      <ParticleBackground emotion="excited" />
      <ManagerNamingModal isOpen={true} onComplete={handleComplete} />
    </div>
  );
}
