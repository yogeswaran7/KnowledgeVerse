import Studio from "../../components/Studio";
export const dynamicParams = false;
export function generateStaticParams() {
  return [
    "learn",
    "classroom",
    "assess",
    "world",
    "profile",
    "library",
    "studio",
    "practice",
    "progress",
    "settings",
  ].map((screen) => ({ screen }));
}
export default async function Page({
  params,
}: {
  params: Promise<{ screen: string }>;
}) {
  return <Studio screen={(await params).screen} />;
}
