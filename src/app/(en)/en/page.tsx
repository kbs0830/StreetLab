import { HomePage } from "@/app/_shared/HomePage";
import { homeMetadata, type SearchParams } from "@/app/_shared/metadata";
import { StreetLabApp } from "@/components/StreetLabApp";
import { en } from "@/i18n/en";

export const generateMetadata = ({ searchParams }: { searchParams: SearchParams }) =>
  homeMetadata(en, searchParams);

export default function Page() {
  return (
    <HomePage t={en}>
      <StreetLabApp />
    </HomePage>
  );
}
