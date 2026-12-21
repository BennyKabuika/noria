"use client";

import { useTransition } from "react";
import { Button, Select } from "@/components/ui";
import { deleteCompanyBySuperAction, setCompanyPlanAction, setCompanyStatusAction } from "@/actions/superadmin";

export function CompanyActions({ id, name, status, plan }: { id: string; name: string; status: string; plan: string }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex items-center justify-end gap-2">
      <Select defaultValue={plan} disabled={pending} className="h-8 w-32 text-xs" onChange={(e) => start(() => setCompanyPlanAction(id, e.target.value))}>
        {["trial", "starter", "business", "enterprise"].map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </Select>
      <Button
        size="sm"
        variant="secondary"
        disabled={pending}
        onClick={() => start(() => setCompanyStatusAction(id, status === "active" ? "suspended" : "active"))}
      >
        {status === "active" ? "Suspendre" : "Réactiver"}
      </Button>
      <Button
        size="sm"
        variant="danger"
        disabled={pending}
        onClick={() => {
          if (confirm(`Supprimer définitivement « ${name} » et toutes ses données ? Action irréversible.`)) start(() => deleteCompanyBySuperAction(id));
        }}
      >
        Supprimer
      </Button>
    </div>
  );
}
