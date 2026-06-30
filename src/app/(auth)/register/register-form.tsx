"use client";

import { useEffect } from "react";
import { useFormState as useActionState, useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { registerUser, type ActionState } from "@/server/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: ActionState = { ok: false };

function Field({
  id,
  label,
  type = "text",
  placeholder,
  autoComplete,
  errors,
}: {
  id: string;
  label: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  errors?: string[];
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} type={type} placeholder={placeholder} autoComplete={autoComplete} />
      {errors && <p className="text-xs text-destructive">{errors[0]}</p>}
    </div>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "登録中..." : "登録する"}
    </Button>
  );
}

export function RegisterForm() {
  const [state, formAction] = useActionState(registerUser, initialState);
  const router = useRouter();

  // 成功したらログイン画面へ
  useEffect(() => {
    if (state.ok) {
      const t = setTimeout(() => router.push("/login"), 1200);
      return () => clearTimeout(t);
    }
  }, [state.ok, router]);

  return (
    <form action={formAction} className="space-y-4">
      <Field id="name" label="氏名" placeholder="山田 太郎" autoComplete="name" errors={state.fieldErrors?.name} />
      <Field id="employeeId" label="社員番号" placeholder="E1004" errors={state.fieldErrors?.employeeId} />
      <Field id="department" label="所属部署（任意）" placeholder="開発部" errors={state.fieldErrors?.department} />
      <Field id="email" label="メールアドレス" type="email" placeholder="you@example.com" autoComplete="email" errors={state.fieldErrors?.email} />
      <Field id="password" label="パスワード" type="password" autoComplete="new-password" errors={state.fieldErrors?.password} />
      <Field id="confirmPassword" label="パスワード（確認）" type="password" autoComplete="new-password" errors={state.fieldErrors?.confirmPassword} />

      {state.message && (
        <p
          className={`rounded-md px-3 py-2 text-sm ${
            state.ok ? "bg-clock-in/10 text-clock-in" : "bg-destructive/10 text-destructive"
          }`}
        >
          {state.message}
        </p>
      )}

      <SubmitButton />
    </form>
  );
}
