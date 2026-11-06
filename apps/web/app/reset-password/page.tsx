import { ResetPasswordScreen } from "@/components/reset-password";
import { connection } from "next/server";

export default async function ResetPasswordPage() {
  await connection();
  return <ResetPasswordScreen />;
}
