import { Suspense } from "react";
import { SignupForm } from "../auth-forms";

export const metadata = { title: "Criar conta" };

export default function SignupPage() {
  return (
    <Suspense>
      <SignupForm />
    </Suspense>
  );
}
