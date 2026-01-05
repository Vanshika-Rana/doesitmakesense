import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
	title: "doesitmakesense",
	description:
		"Does this website make sense to a normal human in ~10 seconds?",
	icons: {
		icon: "/favicon.ico",
	},
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang='en'>
			<body className='antialiased'>{children}</body>
		</html>
	);
}
