import type { ReactNode } from "react";

export default function MentorTemplate({ children }: { children: ReactNode }) {
  return <div className="animate-fadeInUp">{children}</div>;
}
