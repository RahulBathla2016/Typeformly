import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FormRunner } from "@/components/respondent/form-runner";
import { fetchPublicForm } from "@/lib/respondent-api";

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const form = await fetchPublicForm(params.slug).catch(() => null);
  return { title: form?.title ?? "Form" };
}

export default async function RespondentPage({ params }: { params: { slug: string } }) {
  const form = await fetchPublicForm(params.slug);
  if (!form) notFound(); // unknown slug, or the form isn't published
  return <FormRunner form={form} />;
}
