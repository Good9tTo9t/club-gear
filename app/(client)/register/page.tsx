import AuthForm from "@/components/client/AuthForm";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sign up" };

export default function Page() {
  return <AuthForm mode="register" />;
}
