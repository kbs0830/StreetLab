import { EmbedPage } from "@/app/_shared/EmbedPage";
import { embedMetadata, type SearchParams } from "@/app/_shared/metadata";
import { ja } from "@/i18n/ja";

export const metadata = embedMetadata(ja);

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return <EmbedPage t={ja} searchParams={searchParams} />;
}
