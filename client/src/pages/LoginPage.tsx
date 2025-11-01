import { useLocation } from "wouter";
import ParticleBackground from "@/components/ParticleBackground";
import AuthCard from "@/components/AuthCard";

export default function LoginPage() {
  const [, setLocation] = useLocation();

  const handleAuth = (email: string, password: string, isSignup: boolean) => {
    //TODO: remove mock functionality - implement Firebase auth
    console.log("Auth:", { email, password, isSignup });
    setLocation("/naming");
  };

  const handleGoogleAuth = () => {
    //TODO: remove mock functionality - implement Firebase Google auth
    console.log("Google auth clicked");
    setLocation("/naming");
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative">
      <ParticleBackground emotion="calm" />
      <div className="relative z-10">
        <AuthCard onAuth={handleAuth} onGoogleAuth={handleGoogleAuth} />
      </div>
    </div>
  );
}
