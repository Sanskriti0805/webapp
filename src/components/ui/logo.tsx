import Image from "next/image";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  variant?: "icon" | "text" | "full";
  className?: string;
}

export function Logo({
  size = "md",
  variant = "full",
  className = "",
}: LogoProps) {
  const sizeClasses = {
    sm: "h-6 w-6",
    md: "h-8 w-8",
    lg: "h-12 w-12",
  };

  const textSizes = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl",
  };

  const icon = (
    <div className={sizeClasses[size]}>
      <Image
        src="/Logo1.svg"
        alt="Clinix Logo"
        width={size === "sm" ? 24 : size === "md" ? 32 : 48}
        height={size === "sm" ? 24 : size === "md" ? 32 : 48}
        className="w-full h-full"
      />
    </div>
  );

  const text = (
    <span className={`font-bold text-blue-600 ${textSizes[size]}`}>Clinix</span>
  );

  if (variant === "icon") {
    return <div className={className}>{icon}</div>;
  }

  if (variant === "text") {
    return <div className={className}>{text}</div>;
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {icon}
      {text}
    </div>
  );
}
