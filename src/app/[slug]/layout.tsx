import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import {
  buildMetadata,
  JsonLd,
  organizationSchema,
  websiteSchema,
} from "@/lib/seo";
import "./resume.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
  preload: false,
});

export const metadata = buildMetadata({ canonical: "/" });

export default function ResumeLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased bg-white`}>
        <JsonLd data={[organizationSchema(), websiteSchema()]} />
        {children}
        <Analytics />
      </body>
    </html>
  );
}
