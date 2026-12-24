import { ZhProvider } from "@/i18n/client/zh";
import { zh } from "@/i18n/zh";
import { siteMetadata } from "@/app/_shared/metadata";
import { RootDocument } from "@/app/_shared/RootDocument";

export { viewport } from "@/app/_shared/metadata";
export const metadata = siteMetadata(zh);

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <RootDocument htmlLang={zh.htmlLang}>
      <ZhProvider>{children}</ZhProvider>
    </RootDocument>
  );
}
