import { PageTransition } from "@/components/motion/EditorialMotion";

export default function PublicTemplate({ children }: { children: React.ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
