import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VibeLayout - AI Brand Content Engine",
  description: "上传一套素材，生成全平台品牌内容",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
