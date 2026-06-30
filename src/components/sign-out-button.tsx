import { signOut } from "@/auth";
import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";

/** Server Action でサインアウト */
export function SignOutButton() {
  return (
    <form
      action={async () => {
        "use server";
        await signOut({ redirectTo: "/login" });
      }}
    >
      <Button
        type="submit"
        size="sm"
        className="bg-white font-medium text-slate-900 hover:bg-slate-200"
      >
        <LogOut className="h-4 w-4" />
        ログアウト
      </Button>
    </form>
  );
}
