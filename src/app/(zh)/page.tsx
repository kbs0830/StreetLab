import { HomePage } from "@/app/_shared/HomePage";
import { homeMetadata, type SearchParams } from "@/app/_shared/metadata";
import { StreetLabApp } from "@/components/StreetLabApp";
import { zh } from "@/i18n/zh";

export const generateMetadata = ({ searchParams }: { searchParams: SearchParams }) =>
  homeMetadata(zh, searchParams);

export default function Page() {
  return (
    <HomePage t={zh}>
      <StreetLabApp />
    </HomePage>
  );
}
