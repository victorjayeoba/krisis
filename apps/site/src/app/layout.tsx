import { Inter, Newsreader } from "next/font/google";
import "./globals.css";
import { MobileMenu } from "@/components/MobileMenu";

// Free stand-ins for Sphere's licensed Cambon and CoFo Gothic.
const serif = Newsreader({ subsets: ["latin"], weight: "300", variable: "--stand-in-serif" });
const sans = Inter({ subsets: ["latin"], variable: "--stand-in-sans" });

export const metadata = {
  title: "Krisis: scam detection on X Layer",
  description:
    "A neural net compiled to logic gates on X Layer. Every token gets a verdict before you swap.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth" data-scroll-behavior="smooth">
      <body
        className={`gRCkYG_variable daCgAq_variable ${serif.variable} ${sans.variable} font-sans antialiased`}
      >
        {children}
        <MobileMenu />
      </body>
    </html>
  );
}
