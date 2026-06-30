import { redirect } from "next/navigation";

// 自己登録は廃止。アカウントは管理者がユーザー管理画面から発行する。
export default function RegisterPage() {
  redirect("/login");
}
