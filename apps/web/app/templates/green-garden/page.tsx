import type { Metadata } from "next";
import { GreenGardenInvitation } from "@entities/invitation/green-garden";
import { demoContent } from "@pages/green-garden/demo-content";
import { DemoReply } from "@pages/green-garden/reply";

export const metadata: Metadata = {
  title: "Green Garden — свадебное приглашение",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <main>
      <GreenGardenInvitation
        content={demoContent}
        photoUrl="/green-garden/green-photo.webp"
        rsvp={<DemoReply />}
      />
    </main>
  );
}
