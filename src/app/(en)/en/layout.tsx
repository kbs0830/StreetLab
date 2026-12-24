import { EnProvider } from "@/i18n/client/en";
import { en } from "@/i18n/en";
import { siteMetadata } from "@/app/_shared/metadata";
import { RootDocument } from "@/app/_shared/RootDocument";

export { viewport } from "@/app/_shared/metadata";
export const metadata = siteMetadata(en);

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <RootDocument htmlLang={en.htmlLang}>
      <EnProvider>{children}</EnProvider>
    </RootDocument>
  );
}
