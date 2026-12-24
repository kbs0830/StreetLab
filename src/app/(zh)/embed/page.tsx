import { EmbedPage } from "@/app/_shared/EmbedPage";
import { embedMetadata, type SearchParams } from "@/app/_shared/metadata";
import { zh } from "@/i18n/zh";

export const metadata = embedMetadata(zh);

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return <EmbedPage t={zh} searchParams={searchParams} />;
}
