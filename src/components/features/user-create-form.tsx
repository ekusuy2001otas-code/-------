"use client";

import { useRef, useEffect } from "react";
import { useFormState as useActionState, useFormStatus } from "react-dom";
import { createUser } from "@/server/actions/admin";
import type { ActionState } from "@/server/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

const initial: ActionState = { ok: false };

function Err({ msg }: { msg?: string[] }) {
  return msg ? <p className="text-xs text-destructive">{msg[0]}</p> : null;
}

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" disabled={pending}>
      {pending ? "追加中..." : "ユーザーを追加"}
    </Button>
  );
}

export function UserCreateForm() {
  const [state, formAction] = useActionState(createUser, initial);
  const fe = state.fieldErrors;
  const formRef = useRef<HTMLFormElement>(null);

  // 成功時はフォームをリセット
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state.ok]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="employeeId">社員ID（ログインに使用）</Label>
        <Input id="employeeId" name="employeeId" placeholder="E1004" />
        <Err msg={fe?.employeeId} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="name">氏名</Label>
        <Input id="name" name="name" placeholder="佐藤 太郎" />
        <Err msg={fe?.name} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">パスワード（8文字以上・英数字）</Label>
        <Input id="password" name="password" type="text" placeholder="初期パスワード" autoComplete="new-password" />
        <Err msg={fe?.password} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="role">権限</Label>
          <Select id="role" name="role" defaultValue="EMPLOYEE">
            <option value="EMPLOYEE">従業員</option>
            <option value="ADMIN">管理者</option>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="department">部署（任意）</Label>
          <Input id="department" name="department" placeholder="開発部" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="email">メールアドレス（任意）</Label>
        <Input id="email" name="email" type="email" placeholder="任意" autoComplete="off" />
        <Err msg={fe?.email} />
      </div>

      {state.message && (
        <p
          className={`rounded-md px-3 py-2 text-sm ${
            state.ok ? "bg-clock-in/10 text-clock-in" : "bg-destructive/10 text-destructive"
          }`}
        >
          {state.message}
        </p>
      )}

      <Submit />
    </form>
  );
}
