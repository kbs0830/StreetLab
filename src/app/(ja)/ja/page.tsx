import { HomePage } from "@/app/_shared/HomePage";
import { homeMetadata, type SearchParams } from "@/app/_shared/metadata";
import { StreetLabApp } from "@/components/StreetLabApp";
import { ja } from "@/i18n/ja";

export const generateMetadata = ({ searchParams }: { searchParams: SearchParams }) =>
  homeMetadata(ja, searchParams);

export default function Page() {
  return (
    <HomePage t={ja}>
      <StreetLabApp />
    </HomePage>
  );
}
