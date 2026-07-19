import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "小芽打字｜从零开始的指法课",
  description: "为零基础学习者设计的本地打字练习课程，包含循序渐进的指法训练、评分和成长记录。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
