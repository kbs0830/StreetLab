import { JaProvider } from "@/i18n/client/ja";
import { ja } from "@/i18n/ja";
import { siteMetadata } from "@/app/_shared/metadata";
import { RootDocument } from "@/app/_shared/RootDocument";

export { viewport } from "@/app/_shared/metadata";
export const metadata = siteMetadata(ja);

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <RootDocument htmlLang={ja.htmlLang}>
      <JaProvider>{children}</JaProvider>
    </RootDocument>
  );
}
