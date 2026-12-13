import { notFound } from "next/navigation";
import { Builder } from "@/components/builder/builder";
import { api } from "@/lib/builder-api";

export const metadata = { title: "Edit form · Typeformly" };

export default async function EditFormPage({ params }: { params: { id: string } }) {
  const [form, themes] = await Promise.all([
    api.getForm(params.id).catch((e: { status?: number }) => {
      if (e?.status === 404) return null;
      throw e;
    }),
    api.listThemes(),
  ]);
  if (!form) notFound();
  return <Builder initial={form} themes={themes} />;
}
