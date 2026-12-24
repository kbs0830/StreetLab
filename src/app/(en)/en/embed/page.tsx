import { EmbedPage } from "@/app/_shared/EmbedPage";
import { embedMetadata, type SearchParams } from "@/app/_shared/metadata";
import { en } from "@/i18n/en";

export const metadata = embedMetadata(en);

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return <EmbedPage t={en} searchParams={searchParams} />;
}
